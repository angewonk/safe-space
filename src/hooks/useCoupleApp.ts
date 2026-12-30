import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  browserPopupRedirectResolver,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  getAuthErrorMessage,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { advanceDueDate, getTodayKey, toDate } from '../lib/dateUtils';
import type {
  AppNotification,
  AppTab,
  BucketCategory,
  BucketItem,
  CoupleNote,
  CustomImageSource,
  CustomizationItem,
  DailyAnswer,
  Invite,
  LetterKind,
  LoveLetter,
  LoveReason,
  MemoryImageSource,
  MemoryItem,
  NoteCategory,
  NoteColor,
  NotificationType,
  ReminderAssignee,
  ReminderPriority,
  ReminderRecurrence,
  Room,
  SharedReminder,
  ThemeMode,
  UserProfile,
} from '../types';

function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function sortByCreatedDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = toDate(a.createdAt as never)?.getTime() ?? Date.now();
    const tb = toDate(b.createdAt as never)?.getTime() ?? Date.now();
    return tb - ta;
  });
}

function maybeBrowserNotify(title: string, body: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted' && document.hidden) {
    try {
      new Notification(title, { body });
    } catch {
      // ignore on browsers blocking constructor
    }
  }
}

export function useCoupleApp(
  pushToast: (message: string, tone?: 'success' | 'info' | 'error') => void
) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<Invite[]>([]);
  const [sentInvites, setSentInvites] = useState<Invite[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  const [notes, setNotes] = useState<CoupleNote[]>([]);
  const [letters, setLetters] = useState<LoveLetter[]>([]);
  const [reminders, setReminders] = useState<SharedReminder[]>([]);
  const [reasons, setReasons] = useState<LoveReason[]>([]);
  const [bucketItems, setBucketItems] = useState<BucketItem[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [dailyAnswers, setDailyAnswers] = useState<DailyAnswer[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [customizations, setCustomizations] = useState<CustomizationItem[]>([]);

  const [hugBurst, setHugBurst] = useState<{ fromName: string; id: number } | null>(null);
  const seenHugCountRef = useRef<number | null>(null);
  const seenNotifIdsRef = useRef<Set<string> | null>(null);
  const profileBootstrappedRef = useRef<string | null>(null);

  const [urlRoomParam] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('room');
    } catch {
      return null;
    }
  });

  // Check redirect result on mount purely to surface errors if ever triggered
  useEffect(() => {
    let active = true;
    getRedirectResult(auth, browserPopupRedirectResolver).catch((err) => {
      if (!active) return;
      const msg = getAuthErrorMessage(err);
      if (msg) setAuthError(msg);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setRooms([]);
        setRoomsLoaded(false);
        setPendingInvites([]);
        setSentInvites([]);
        setActiveRoomId(null);
        setNotes([]);
        setLetters([]);
        setReminders([]);
        setReasons([]);
        setBucketItems([]);
        setMemories([]);
        setDailyAnswers([]);
        setNotifications([]);
        setCustomizations([]);
        seenHugCountRef.current = null;
        seenNotifIdsRef.current = null;
        profileBootstrappedRef.current = null;
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;
  const userEmailLower = (user?.email ?? '').toLowerCase();

  // Bootstrap owner-only user profile once on sign-in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (profileBootstrappedRef.current === user.uid) return;
    profileBootstrappedRef.current = user.uid;

    const userRef = doc(db, 'users', user.uid);
    getDoc(userRef)
      .then((snap) => {
        if (!snap.exists()) {
          const initialName = (user.displayName || user.email?.split('@')[0] || 'Partner').slice(
            0,
            60
          );
          const payload = {
            uid: user.uid,
            displayName: initialName,
            nickname: initialName.split(' ')[0].slice(0, 40),
            email: (user.email || '').toLowerCase().slice(0, 120),
            photoURL: (user.photoURL || '').slice(0, 500),
            activeRoomId: '',
            theme: 'light' as ThemeMode,
            browserNotifications: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          return setDoc(userRef, payload).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`)
          );
        }
        return undefined;
      })
      .catch((err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`));
  }, [authReady, user]);

  // Listen to own profile
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}`;
    return onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
  }, [authReady, uid]);

  // Listen to rooms where user is a member
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = 'rooms';
    const q = query(collection(db, path), where('memberUids', 'array-contains', uid), limit(10));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Room, 'id'>) }));
        setRooms(sortByCreatedDesc(list));
        setRoomsLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  }, [authReady, uid]);

  // Keep activeRoomId synced
  useEffect(() => {
    if (!roomsLoaded) return;
    if (rooms.length === 0) {
      setActiveRoomId(null);
      return;
    }
    if (activeRoomId && rooms.some((r) => r.id === activeRoomId)) return;
    if (profile?.activeRoomId && rooms.some((r) => r.id === profile.activeRoomId)) {
      setActiveRoomId(profile.activeRoomId);
      return;
    }
    if (urlRoomParam && rooms.some((r) => r.id === urlRoomParam)) {
      setActiveRoomId(urlRoomParam);
      return;
    }
    setActiveRoomId(rooms[0].id);
  }, [roomsLoaded, rooms, activeRoomId, profile?.activeRoomId, urlRoomParam]);

  // Listen to incoming pending invites for verified user email
  useEffect(() => {
    if (!authReady || !uid || !userEmailLower || !user?.emailVerified) {
      setPendingInvites([]);
      return;
    }
    const path = 'invites';
    const q = query(
      collection(db, path),
      where('inviteeEmail', '==', userEmailLower),
      limit(20)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }))
          .filter((inv) => inv.status === 'pending');
        setPendingInvites(sortByCreatedDesc(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  }, [authReady, uid, userEmailLower, user?.emailVerified]);

  // Listen to sent invites by this user
  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified) {
      setSentInvites([]);
      return;
    }
    const path = 'invites';
    const q = query(collection(db, path), where('inviterUid', '==', uid), limit(20));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invite, 'id'>) }));
        setSentInvites(sortByCreatedDesc(list));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
  }, [authReady, uid, user?.emailVerified]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId) ?? null,
    [rooms, activeRoomId]
  );

  // Trigger virtual hug animation when partner sends a new hug
  useEffect(() => {
    if (!activeRoom || !uid) {
      seenHugCountRef.current = null;
      return;
    }
    const prev = seenHugCountRef.current;
    seenHugCountRef.current = activeRoom.lastHugCount;
    if (prev !== null && activeRoom.lastHugCount > prev) {
      setHugBurst({
        fromName: activeRoom.lastHugByName || 'Your partner',
        id: Date.now(),
      });
      window.setTimeout(() => setHugBurst(null), 2600);
      if (activeRoom.lastHugByUid !== uid) {
        maybeBrowserNotify(
          'Virtual hug!',
          `${activeRoom.lastHugByName} just sent you a warm hug.`,
          Boolean(profile?.browserNotifications)
        );
      }
    }
  }, [activeRoom?.lastHugCount, activeRoom?.lastHugByUid, activeRoom?.lastHugByName, activeRoom, uid, profile?.browserNotifications]);

  // Room subcollection listeners gated on authReady && uid && activeRoomId
  useEffect(() => {
    if (!authReady || !uid || !activeRoomId) {
      setNotes([]);
      setLetters([]);
      setReminders([]);
      setReasons([]);
      setBucketItems([]);
      setMemories([]);
      setDailyAnswers([]);
      setNotifications([]);
      setCustomizations([]);
      seenNotifIdsRef.current = null;
      return;
    }

    const notesPath = `rooms/${activeRoomId}/notes`;
    const lettersPath = `rooms/${activeRoomId}/letters`;
    const remindersPath = `rooms/${activeRoomId}/reminders`;
    const reasonsPath = `rooms/${activeRoomId}/reasons`;
    const bucketPath = `rooms/${activeRoomId}/bucketList`;
    const memoriesPath = `rooms/${activeRoomId}/memories`;
    const answersPath = `rooms/${activeRoomId}/dailyAnswers`;
    const notifPath = `rooms/${activeRoomId}/notifications`;
    const customPath = `rooms/${activeRoomId}/customization`;

    const unsubs = [
      onSnapshot(
        query(collection(db, notesPath), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoupleNote, 'id'>) }));
          setNotes(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, notesPath)
      ),
      onSnapshot(
        query(collection(db, lettersPath), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoveLetter, 'id'>) }));
          setLetters(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, lettersPath)
      ),
      onSnapshot(
        query(collection(db, remindersPath), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SharedReminder, 'id'>),
          }));
          setReminders(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, remindersPath)
      ),
      onSnapshot(
        query(collection(db, reasonsPath), limit(120)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoveReason, 'id'>) }));
          setReasons(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, reasonsPath)
      ),
      onSnapshot(
        query(collection(db, bucketPath), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BucketItem, 'id'>) }));
          setBucketItems(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, bucketPath)
      ),
      onSnapshot(
        query(collection(db, memoriesPath), limit(40)),
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryItem, 'id'>) }));
          setMemories(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, memoriesPath)
      ),
      onSnapshot(
        query(collection(db, answersPath), limit(60)),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DailyAnswer, 'id'>),
          }));
          setDailyAnswers(sortByCreatedDesc(list));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, answersPath)
      ),
      onSnapshot(
        query(collection(db, notifPath), limit(50)),
        (snap) => {
          const list = sortByCreatedDesc(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }))
          );
          if (seenNotifIdsRef.current !== null) {
            for (const item of list) {
              if (!seenNotifIdsRef.current.has(item.id) && item.actorUid !== uid) {
                maybeBrowserNotify(item.title, item.body, Boolean(profile?.browserNotifications));
              }
            }
          }
          seenNotifIdsRef.current = new Set(list.map((i) => i.id));
          setNotifications(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, notifPath)
      ),
      onSnapshot(
        query(collection(db, customPath), limit(10)),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomizationItem, 'id'>),
          }));
          setCustomizations(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, customPath)
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, activeRoomId, profile?.browserNotifications]);

  // Display name helpers
  const myDisplayName = useMemo(() => {
    const raw = profile?.nickname || profile?.displayName || user?.displayName || 'You';
    return raw.slice(0, 60);
  }, [profile?.nickname, profile?.displayName, user?.displayName]);

  const heroCustomization = useMemo(
    () => customizations.find((c) => c.id === 'hero') ?? null,
    [customizations]
  );

  const featuredNoteCustomization = useMemo(
    () => customizations.find((c) => c.id === 'featured_note') ?? null,
    [customizations]
  );

  const partner1AvatarCustom = useMemo(
    () => customizations.find((c) => c.id === 'avatar_partner1') ?? null,
    [customizations]
  );

  const partner2AvatarCustom = useMemo(
    () => customizations.find((c) => c.id === 'avatar_partner2') ?? null,
    [customizations]
  );

  const partnerInfo = useMemo(() => {
    if (!activeRoom || !uid) return null;
    const amPartner1 = activeRoom.partner1Uid === uid;
    if (amPartner1) {
      if (!activeRoom.partner2Uid) return null;
      return {
        uid: activeRoom.partner2Uid,
        name: activeRoom.partner2Nickname || activeRoom.partner2Name || 'Partner',
        fullName: activeRoom.partner2Name || 'Partner',
        photo: partner2AvatarCustom?.imageUrl || activeRoom.partner2Photo || '',
      };
    }
    return {
      uid: activeRoom.partner1Uid,
      name: activeRoom.partner1Nickname || activeRoom.partner1Name || 'Partner',
      fullName: activeRoom.partner1Name || 'Partner',
      photo: partner1AvatarCustom?.imageUrl || activeRoom.partner1Photo || '',
    };
  }, [activeRoom, uid, partner1AvatarCustom?.imageUrl, partner2AvatarCustom?.imageUrl]);

  const myInfo = useMemo(() => {
    if (!activeRoom || !uid) {
      return {
        uid: uid || '',
        name: myDisplayName,
        photo: profile?.photoURL || user?.photoURL || '',
        role: 'partner1' as const,
      };
    }
    const amPartner1 = activeRoom.partner1Uid === uid;
    const customMyPhoto = amPartner1
      ? partner1AvatarCustom?.imageUrl
      : partner2AvatarCustom?.imageUrl;
    return {
      uid,
      name: amPartner1
        ? activeRoom.partner1Nickname || activeRoom.partner1Name || myDisplayName
        : activeRoom.partner2Nickname || activeRoom.partner2Name || myDisplayName,
      photo:
        customMyPhoto ||
        (amPartner1
          ? activeRoom.partner1Photo || profile?.photoURL || user?.photoURL || ''
          : activeRoom.partner2Photo || profile?.photoURL || user?.photoURL || ''),
      role: amPartner1 ? ('partner1' as const) : ('partner2' as const),
    };
  }, [
    activeRoom,
    uid,
    myDisplayName,
    profile?.photoURL,
    user?.photoURL,
    partner1AvatarCustom?.imageUrl,
    partner2AvatarCustom?.imageUrl,
  ]);

  const addNotification = useCallback(
    async (
      targetRoomId: string,
      type: NotificationType,
      title: string,
      body: string,
      targetTab: AppTab | ''
    ) => {
      if (!user) return;
      const notifId = makeId('ntf');
      const path = `rooms/${targetRoomId}/notifications/${notifId}`;
      try {
        await setDoc(doc(db, 'rooms', targetRoomId, 'notifications', notifId), {
          roomId: targetRoomId,
          type,
          title: title.slice(0, 140),
          body: body.slice(0, 300),
          actorUid: user.uid,
          actorName: myInfo.name.slice(0, 60),
          targetTab,
          readByUids: [user.uid],
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, myInfo.name]
  );

  // --- Room Creation & Invite Actions ---
  const createRoom = useCallback(
    async (title: string, anniversaryDate: string, myNickname: string) => {
      if (!user) return;
      const roomId = makeId('room');
      const cleanTitle = title.trim().slice(0, 80) || 'Our Little World';
      const cleanNick = myNickname.trim().slice(0, 40);
      const displayName = (profile?.displayName || user.displayName || 'Partner').slice(0, 60);
      const photo = (profile?.photoURL || user.photoURL || '').slice(0, 500);
      const dateVal = /^\d{4}-\d{2}-\d{2}$/.test(anniversaryDate) ? anniversaryDate : getTodayKey();

      const batch = writeBatch(db);
      batch.set(doc(db, 'rooms', roomId), {
        title: cleanTitle,
        ownerUid: user.uid,
        memberUids: [user.uid],
        partner1Uid: user.uid,
        partner1Name: displayName,
        partner1Nickname: cleanNick,
        partner1Photo: photo,
        partner2Uid: '',
        partner2Name: '',
        partner2Nickname: '',
        partner2Photo: '',
        acceptedInviteId: '',
        anniversaryDate: dateVal,
        lastHugByUid: '',
        lastHugByName: '',
        lastHugCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (profile) {
        batch.update(doc(db, 'users', user.uid), {
          nickname: cleanNick,
          activeRoomId: roomId,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        setActiveRoomId(roomId);
        pushToast('Your private couple space is ready!', 'success');
        await addNotification(
          roomId,
          'system',
          `${cleanNick || displayName} created “${cleanTitle}”`,
          'Invite your partner in Settings using their exact Gmail address.',
          'settings'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `rooms/${roomId}`);
      }
    },
    [user, profile, pushToast, addNotification]
  );

  const sendInvite = useCallback(
    async (inviteeEmailRaw: string) => {
      if (!user || !activeRoom) return false;
      const email = inviteeEmailRaw.trim().toLowerCase();
      if (!email || !email.includes('@') || !email.includes('.')) {
        pushToast('Please enter a valid email address.', 'error');
        return false;
      }
      if (email === (user.email || '').toLowerCase()) {
        pushToast('Enter your partner’s email address, not your own.', 'error');
        return false;
      }
      if (activeRoom.memberUids.length >= 2) {
        pushToast('Both partners are already in this space.', 'info');
        return false;
      }
      const existingPending = sentInvites.find(
        (i) => i.roomId === activeRoom.id && i.inviteeEmail === email && i.status === 'pending'
      );
      if (existingPending) {
        pushToast('An invite to that email is already pending.', 'info');
        return false;
      }

      const inviteId = makeId('inv');
      try {
        await setDoc(doc(db, 'invites', inviteId), {
          roomId: activeRoom.id,
          roomTitle: activeRoom.title.slice(0, 80),
          inviterUid: user.uid,
          inviterName: myInfo.name.slice(0, 60),
          inviteeEmail: email.slice(0, 120),
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast(`Invite sent to ${email}!`, 'success');
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `invites/${inviteId}`);
      }
    },
    [user, activeRoom, sentInvites, myInfo.name, pushToast]
  );

  const revokeInvite = useCallback(
    async (inviteId: string) => {
      try {
        await updateDoc(doc(db, 'invites', inviteId), {
          status: 'revoked',
          updatedAt: serverTimestamp(),
        });
        pushToast('Invite revoked.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `invites/${inviteId}`);
      }
    },
    [pushToast]
  );

  const acceptInvite = useCallback(
    async (invite: Invite) => {
      if (!user) return;
      const roomRef = doc(db, 'rooms', invite.roomId);
      const inviteRef = doc(db, 'invites', invite.id);
      const displayName = (profile?.displayName || user.displayName || 'Partner').slice(0, 60);
      const nickname = (profile?.nickname || displayName.split(' ')[0] || '').slice(0, 40);
      const photo = (profile?.photoURL || user.photoURL || '').slice(0, 500);

      const batch = writeBatch(db);
      batch.update(inviteRef, {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
      batch.update(roomRef, {
        memberUids: [invite.inviterUid, user.uid],
        partner2Uid: user.uid,
        partner2Name: displayName,
        partner2Nickname: nickname,
        partner2Photo: photo,
        acceptedInviteId: invite.id,
        updatedAt: serverTimestamp(),
      });
      if (profile) {
        batch.update(doc(db, 'users', user.uid), {
          activeRoomId: invite.roomId,
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        setActiveRoomId(invite.roomId);
        // Clean ?room= param without reloading
        if (window.location.search.includes('room=')) {
          window.history.replaceState({}, '', window.location.pathname + window.location.hash);
        }
        pushToast(`Welcome to “${invite.roomTitle}”!`, 'success');
        await addNotification(
          invite.roomId,
          'system',
          `${nickname || displayName} joined your shared space`,
          'You are both connected in real time now.',
          'home'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `invites/${invite.id}`);
      }
    },
    [user, profile, pushToast, addNotification]
  );

  const declineInvite = useCallback(
    async (invite: Invite) => {
      try {
        await updateDoc(doc(db, 'invites', invite.id), {
          status: 'declined',
          updatedAt: serverTimestamp(),
        });
        pushToast('Invite declined.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `invites/${invite.id}`);
      }
    },
    [pushToast]
  );

  // --- Notes CRUD ---
  const saveNote = useCallback(
    async (input: {
      id?: string;
      title: string;
      content: string;
      category: NoteCategory;
      color: NoteColor;
      isPinned?: boolean;
      isFavorite?: boolean;
    }) => {
      if (!user || !activeRoomId) return;
      const cleanContent = input.content.trim().slice(0, 3000);
      if (!cleanContent) return;
      const cleanTitle = input.title.trim().slice(0, 120);

      if (input.id) {
        try {
          await updateDoc(doc(db, 'rooms', activeRoomId, 'notes', input.id), {
            title: cleanTitle,
            content: cleanContent,
            category: input.category,
            color: input.color,
            updatedByUid: user.uid,
            updatedByName: myInfo.name.slice(0, 60),
            updatedAt: serverTimestamp(),
          });
          pushToast('Note updated.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoomId}/notes/${input.id}`);
        }
      } else {
        const noteId = makeId('note');
        try {
          await setDoc(doc(db, 'rooms', activeRoomId, 'notes', noteId), {
            roomId: activeRoomId,
            title: cleanTitle,
            content: cleanContent,
            category: input.category,
            color: input.color,
            isPinned: Boolean(input.isPinned),
            isFavorite: Boolean(input.isFavorite),
            createdByUid: user.uid,
            createdByName: myInfo.name.slice(0, 60),
            updatedByUid: user.uid,
            updatedByName: myInfo.name.slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('Note pinned to your board.', 'success');
          await addNotification(
            activeRoomId,
            'note',
            `${myInfo.name} added a new note`,
            cleanTitle || cleanContent.slice(0, 90),
            'notes'
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `rooms/${activeRoomId}/notes/${noteId}`);
        }
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const toggleNoteFlag = useCallback(
    async (note: CoupleNote, field: 'isPinned' | 'isFavorite') => {
      if (!user || !activeRoomId) return;
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'notes', note.id), {
          [field]: !note[field],
          updatedByUid: user.uid,
          updatedByName: myInfo.name.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoomId}/notes/${note.id}`);
      }
    },
    [user, activeRoomId, myInfo.name]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'notes', noteId));
        pushToast('Note removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/notes/${noteId}`);
      }
    },
    [activeRoomId, pushToast]
  );

  // --- Love Letters CRUD ---
  const createLetter = useCallback(
    async (input: {
      kind: LetterKind;
      title: string;
      content: string;
      openCondition?: string;
      unlockAt?: string;
    }) => {
      if (!user || !activeRoomId) return;
      const cleanContent = input.content.trim().slice(0, 5000);
      if (!cleanContent) return;
      const letterId = makeId('ltr');
      const title = input.title.trim().slice(0, 120);
      const condition = (input.openCondition || '').trim().slice(0, 120);
      const unlockAt = (input.unlockAt || '').trim().slice(0, 40);

      try {
        await setDoc(doc(db, 'rooms', activeRoomId, 'letters', letterId), {
          roomId: activeRoomId,
          kind: input.kind,
          title,
          content: cleanContent,
          openCondition: condition,
          unlockAt,
          isOpened: input.kind === 'message',
          isFavorite: false,
          reactions: [],
          createdByUid: user.uid,
          createdByName: myInfo.name.slice(0, 60),
          updatedByName: myInfo.name.slice(0, 60),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast(
          input.kind === 'scheduled'
            ? 'Scheduled letter tucked away.'
            : input.kind === 'open_when'
              ? 'Open-when envelope sealed.'
              : 'Little love message sent.',
          'success'
        );
        await addNotification(
          activeRoomId,
          input.kind === 'scheduled' ? 'scheduled' : 'letter',
          input.kind === 'scheduled'
            ? `${myInfo.name} scheduled a love letter`
            : input.kind === 'open_when'
              ? `${myInfo.name} sealed an Open-When letter`
              : `${myInfo.name} left a sweet message for you`,
          input.kind === 'open_when' ? condition : title || cleanContent.slice(0, 90),
          'letters'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `rooms/${activeRoomId}/letters/${letterId}`);
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const toggleLetterFavorite = useCallback(
    async (letter: LoveLetter) => {
      if (!activeRoomId) return;
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'letters', letter.id), {
          isFavorite: !letter.isFavorite,
          updatedByName: myInfo.name.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoomId}/letters/${letter.id}`);
      }
    },
    [activeRoomId, myInfo.name]
  );

  const markLetterOpened = useCallback(
    async (letter: LoveLetter) => {
      if (!activeRoomId || letter.isOpened) return;
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'letters', letter.id), {
          isOpened: true,
          updatedByName: myInfo.name.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoomId}/letters/${letter.id}`);
      }
    },
    [activeRoomId, myInfo.name]
  );

  const toggleLetterReaction = useCallback(
    async (letter: LoveLetter, emoji: string) => {
      if (!user || !activeRoomId) return;
      const token = `${user.uid}:${emoji}`;
      const exists = letter.reactions.includes(token);
      const next = exists
        ? letter.reactions.filter((r) => r !== token)
        : [...letter.reactions, token].slice(-20);
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'letters', letter.id), {
          reactions: next,
          updatedByName: myInfo.name.slice(0, 60),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoomId}/letters/${letter.id}`);
      }
    },
    [user, activeRoomId, myInfo.name]
  );

  const deleteLetter = useCallback(
    async (letterId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'letters', letterId));
        pushToast('Letter deleted.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/letters/${letterId}`);
      }
    },
    [activeRoomId, pushToast]
  );

  // --- Reasons Why I Love You ---
  const addReason = useCallback(
    async (text: string) => {
      if (!user || !activeRoomId) return;
      const clean = text.trim().slice(0, 500);
      if (!clean) return;
      const reasonId = makeId('rsn');
      try {
        await setDoc(doc(db, 'rooms', activeRoomId, 'reasons', reasonId), {
          roomId: activeRoomId,
          text: clean,
          createdByUid: user.uid,
          createdByName: myInfo.name.slice(0, 60),
          createdAt: serverTimestamp(),
        });
        pushToast('Added to Reasons Why I Love You.', 'success');
        await addNotification(
          activeRoomId,
          'reason',
          `${myInfo.name} added a reason they love you`,
          clean.slice(0, 90),
          'letters'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `rooms/${activeRoomId}/reasons/${reasonId}`);
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const deleteReason = useCallback(
    async (reasonId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'reasons', reasonId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/reasons/${reasonId}`);
      }
    },
    [activeRoomId]
  );

  // --- Reminders CRUD ---
  const saveReminder = useCallback(
    async (input: {
      id?: string;
      title: string;
      description: string;
      dueDate: string;
      dueTime: string;
      assignedTo: ReminderAssignee;
      priority: ReminderPriority;
      recurrence: ReminderRecurrence;
    }) => {
      if (!user || !activeRoomId) return;
      const title = input.title.trim().slice(0, 120);
      if (!title) return;
      const description = input.description.trim().slice(0, 1000);
      const dueDate = input.dueDate.trim().slice(0, 10);
      const dueTime = input.dueTime.trim().slice(0, 5);

      if (input.id) {
        try {
          await updateDoc(doc(db, 'rooms', activeRoomId, 'reminders', input.id), {
            title,
            description,
            dueDate,
            dueTime,
            assignedTo: input.assignedTo,
            priority: input.priority,
            recurrence: input.recurrence,
            updatedAt: serverTimestamp(),
          });
          pushToast('Reminder updated.', 'success');
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `rooms/${activeRoomId}/reminders/${input.id}`
          );
        }
      } else {
        const remId = makeId('rem');
        try {
          await setDoc(doc(db, 'rooms', activeRoomId, 'reminders', remId), {
            roomId: activeRoomId,
            title,
            description,
            dueDate,
            dueTime,
            assignedTo: input.assignedTo,
            priority: input.priority,
            recurrence: input.recurrence,
            completed: false,
            completedByUid: '',
            completedByName: '',
            createdByUid: user.uid,
            createdByName: myInfo.name.slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('Reminder added.', 'success');
          await addNotification(
            activeRoomId,
            'reminder',
            `${myInfo.name} added a reminder`,
            title,
            'reminders'
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `rooms/${activeRoomId}/reminders/${remId}`
          );
        }
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const toggleReminderComplete = useCallback(
    async (reminder: SharedReminder) => {
      if (!user || !activeRoomId) return;
      const markingDone = !reminder.completed;

      if (markingDone && reminder.recurrence !== 'none' && reminder.dueDate) {
        const nextDate = advanceDueDate(reminder.dueDate, reminder.recurrence);
        try {
          await updateDoc(doc(db, 'rooms', activeRoomId, 'reminders', reminder.id), {
            dueDate: nextDate,
            completed: false,
            completedByUid: user.uid,
            completedByName: myInfo.name.slice(0, 60),
            updatedAt: serverTimestamp(),
          });
          pushToast(`Checked off! Next ${reminder.recurrence} reminder set for ${nextDate}.`, 'success');
          await addNotification(
            activeRoomId,
            'reminder',
            `${myInfo.name} completed a recurring reminder`,
            `${reminder.title} (next: ${nextDate})`,
            'reminders'
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `rooms/${activeRoomId}/reminders/${reminder.id}`
          );
        }
        return;
      }

      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'reminders', reminder.id), {
          completed: markingDone,
          completedByUid: markingDone ? user.uid : '',
          completedByName: markingDone ? myInfo.name.slice(0, 60) : '',
          updatedAt: serverTimestamp(),
        });
        if (markingDone) {
          await addNotification(
            activeRoomId,
            'reminder',
            `${myInfo.name} completed a reminder`,
            reminder.title,
            'reminders'
          );
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rooms/${activeRoomId}/reminders/${reminder.id}`
        );
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const deleteReminder = useCallback(
    async (reminderId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'reminders', reminderId));
        pushToast('Reminder deleted.', 'info');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `rooms/${activeRoomId}/reminders/${reminderId}`
        );
      }
    },
    [activeRoomId, pushToast]
  );

  // --- Bucket List CRUD ---
  const saveBucketItem = useCallback(
    async (input: {
      id?: string;
      title: string;
      description: string;
      category: BucketCategory;
      targetSeason: string;
    }) => {
      if (!user || !activeRoomId) return;
      const title = input.title.trim().slice(0, 140);
      if (!title) return;
      const description = input.description.trim().slice(0, 600);
      const targetSeason = input.targetSeason.trim().slice(0, 40);

      if (input.id) {
        try {
          await updateDoc(doc(db, 'rooms', activeRoomId, 'bucketList', input.id), {
            title,
            description,
            category: input.category,
            targetSeason,
            updatedAt: serverTimestamp(),
          });
          pushToast('Bucket list dream updated.', 'success');
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `rooms/${activeRoomId}/bucketList/${input.id}`
          );
        }
      } else {
        const itemId = makeId('bkt');
        try {
          await setDoc(doc(db, 'rooms', activeRoomId, 'bucketList', itemId), {
            roomId: activeRoomId,
            title,
            description,
            category: input.category,
            completed: false,
            completedByName: '',
            targetSeason,
            createdByUid: user.uid,
            createdByName: myInfo.name.slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('Added to our bucket list.', 'success');
          await addNotification(
            activeRoomId,
            'bucket',
            `${myInfo.name} added to your bucket list`,
            title,
            'bucket'
          );
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `rooms/${activeRoomId}/bucketList/${itemId}`
          );
        }
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const toggleBucketItem = useCallback(
    async (item: BucketItem) => {
      if (!activeRoomId) return;
      const nextDone = !item.completed;
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'bucketList', item.id), {
          completed: nextDone,
          completedByName: nextDone ? myInfo.name.slice(0, 60) : '',
          updatedAt: serverTimestamp(),
        });
        if (nextDone) {
          pushToast('Dream checked off together!', 'success');
          await addNotification(
            activeRoomId,
            'bucket',
            `${myInfo.name} checked off a bucket list dream`,
            item.title,
            'bucket'
          );
        }
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rooms/${activeRoomId}/bucketList/${item.id}`
        );
      }
    },
    [activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const deleteBucketItem = useCallback(
    async (itemId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'bucketList', itemId));
        pushToast('Bucket list item removed.', 'info');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          `rooms/${activeRoomId}/bucketList/${itemId}`
        );
      }
    },
    [activeRoomId, pushToast]
  );

  // --- Memories CRUD ---
  const addMemory = useCallback(
    async (input: {
      title: string;
      caption: string;
      date: string;
      imageUrl: string;
      imageSource: MemoryImageSource;
    }) => {
      if (!user || !activeRoomId) return;
      const title = input.title.trim().slice(0, 100);
      if (!title) return;
      const memoryId = makeId('mem');
      try {
        await setDoc(doc(db, 'rooms', activeRoomId, 'memories', memoryId), {
          roomId: activeRoomId,
          title,
          caption: input.caption.trim().slice(0, 600),
          date: input.date.trim().slice(0, 10),
          imageUrl: input.imageUrl.slice(0, 320000),
          imageSource: input.imageSource,
          createdByUid: user.uid,
          createdByName: myInfo.name.slice(0, 60),
          createdAt: serverTimestamp(),
        });
        pushToast('Memory saved to your wall.', 'success');
        await addNotification(
          activeRoomId,
          'memory',
          `${myInfo.name} added a new memory`,
          title,
          'memories'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `rooms/${activeRoomId}/memories/${memoryId}`);
      }
    },
    [user, activeRoomId, myInfo.name, pushToast, addNotification]
  );

  const updateMemory = useCallback(
    async (input: {
      id: string;
      title: string;
      caption: string;
      date: string;
      imageUrl: string;
      imageSource: MemoryImageSource;
    }) => {
      if (!user || !activeRoomId) return;
      const title = input.title.trim().slice(0, 100);
      if (!title) return;
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'memories', input.id), {
          title,
          caption: input.caption.trim().slice(0, 600),
          date: input.date.trim().slice(0, 10),
          imageUrl: input.imageUrl.slice(0, 320000),
          imageSource: input.imageSource,
        });
        pushToast('Memory updated.', 'success');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rooms/${activeRoomId}/memories/${input.id}`
        );
      }
    },
    [user, activeRoomId, pushToast]
  );

  const deleteMemory = useCallback(
    async (memoryId: string) => {
      if (!activeRoomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', activeRoomId, 'memories', memoryId));
        pushToast('Memory removed.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/memories/${memoryId}`);
      }
    },
    [activeRoomId, pushToast]
  );

  // --- Room Customization (Hero Banner, Featured Note, Avatars) ---
  const upsertCustomization = useCallback(
    async (
      itemId: 'hero' | 'featured_note' | 'avatar_partner1' | 'avatar_partner2',
      kind: 'hero' | 'note' | 'avatar',
      data: { text: string; imageUrl: string; imageSource: CustomImageSource }
    ) => {
      if (!user || !activeRoomId) return;
      const ref = doc(db, 'rooms', activeRoomId, 'customization', itemId);
      const existsAlready = customizations.some((c) => c.id === itemId);
      try {
        if (existsAlready) {
          await updateDoc(ref, {
            text: data.text.slice(0, 280),
            imageUrl: data.imageUrl.slice(0, 320000),
            imageSource: data.imageSource,
            updatedByUid: user.uid,
            updatedByName: myInfo.name.slice(0, 60),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            roomId: activeRoomId,
            kind,
            text: data.text.slice(0, 280),
            imageUrl: data.imageUrl.slice(0, 320000),
            imageSource: data.imageSource,
            updatedByUid: user.uid,
            updatedByName: myInfo.name.slice(0, 60),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existsAlready ? OperationType.UPDATE : OperationType.CREATE,
          `rooms/${activeRoomId}/customization/${itemId}`
        );
      }
    },
    [user, activeRoomId, customizations, myInfo.name]
  );

  const saveHeroImage = useCallback(
    async (imageSource: CustomImageSource, imageUrl: string) => {
      if (!activeRoomId) return;
      await upsertCustomization('hero', 'hero', {
        text: '',
        imageUrl,
        imageSource,
      });
      pushToast('Home banner photo updated for both of you.', 'success');
      await addNotification(
        activeRoomId,
        'system',
        `${myInfo.name} updated your home banner photo`,
        'Check out the new look on Home.',
        'home'
      );
    },
    [activeRoomId, upsertCustomization, pushToast, addNotification, myInfo.name]
  );

  const resetHeroImage = useCallback(async () => {
    if (!activeRoomId) return;
    try {
      await deleteDoc(doc(db, 'rooms', activeRoomId, 'customization', 'hero'));
      pushToast('Home banner reset to default.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/customization/hero`);
    }
  }, [activeRoomId, pushToast]);

  const saveFeaturedNote = useCallback(
    async (text: string) => {
      if (!activeRoomId) return;
      const clean = text.trim().slice(0, 280);
      if (!clean) return;
      await upsertCustomization('featured_note', 'note', {
        text: clean,
        imageUrl: '',
        imageSource: 'default',
      });
      pushToast('Pinned note updated for both of you.', 'success');
      await addNotification(
        activeRoomId,
        'note',
        `${myInfo.name} updated “A little note for right now”`,
        clean.slice(0, 90),
        'home'
      );
    },
    [activeRoomId, upsertCustomization, pushToast, addNotification, myInfo.name]
  );

  const clearFeaturedNote = useCallback(async () => {
    if (!activeRoomId) return;
    try {
      await deleteDoc(doc(db, 'rooms', activeRoomId, 'customization', 'featured_note'));
      pushToast('Switched back to random sweet notes.', 'info');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `rooms/${activeRoomId}/customization/featured_note`
      );
    }
  }, [activeRoomId, pushToast]);

  const saveMyAvatar = useCallback(
    async (imageSource: CustomImageSource, imageUrl: string) => {
      if (!activeRoomId) return;
      const slot = myInfo.role === 'partner1' ? 'avatar_partner1' : 'avatar_partner2';
      await upsertCustomization(slot, 'avatar', {
        text: '',
        imageUrl,
        imageSource,
      });
      pushToast('Profile photo updated.', 'success');
    },
    [activeRoomId, myInfo.role, upsertCustomization, pushToast]
  );

  const resetMyAvatar = useCallback(async () => {
    if (!activeRoomId) return;
    const slot = myInfo.role === 'partner1' ? 'avatar_partner1' : 'avatar_partner2';
    try {
      await deleteDoc(doc(db, 'rooms', activeRoomId, 'customization', slot));
      pushToast('Switched back to your Google photo.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rooms/${activeRoomId}/customization/${slot}`);
    }
  }, [activeRoomId, myInfo.role, pushToast]);

  // --- Daily Question ---
  const submitDailyAnswer = useCallback(
    async (dateKey: string, question: string, answer: string) => {
      if (!user || !activeRoomId) return;
      const clean = answer.trim().slice(0, 1000);
      if (!clean) return;
      const answerId = `${dateKey}_${user.uid}`;
      const existing = dailyAnswers.find((a) => a.id === answerId);
      try {
        if (existing) {
          await updateDoc(doc(db, 'rooms', activeRoomId, 'dailyAnswers', answerId), {
            answer: clean,
            authorName: myInfo.name.slice(0, 60),
            updatedAt: serverTimestamp(),
          });
          pushToast('Your answer was updated.', 'success');
        } else {
          await setDoc(doc(db, 'rooms', activeRoomId, 'dailyAnswers', answerId), {
            roomId: activeRoomId,
            dateKey,
            question: question.slice(0, 300),
            answer: clean,
            authorUid: user.uid,
            authorName: myInfo.name.slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('Your answer is shared!', 'success');
          await addNotification(
            activeRoomId,
            'question',
            `${myInfo.name} answered today’s question`,
            clean.slice(0, 90),
            'home'
          );
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existing ? OperationType.UPDATE : OperationType.CREATE,
          `rooms/${activeRoomId}/dailyAnswers/${answerId}`
        );
      }
    },
    [user, activeRoomId, dailyAnswers, myInfo.name, pushToast, addNotification]
  );

  // --- Virtual Hug ---
  const sendVirtualHug = useCallback(async () => {
    if (!user || !activeRoom) return;
    try {
      await updateDoc(doc(db, 'rooms', activeRoom.id), {
        lastHugByUid: user.uid,
        lastHugByName: myInfo.name.slice(0, 60),
        lastHugCount: (activeRoom.lastHugCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
      await addNotification(
        activeRoom.id,
        'hug',
        `${myInfo.name} sent a virtual hug`,
        'Squeezing you extra tight from here.',
        'home'
      );
      pushToast('Virtual hug sent!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoom.id}`);
    }
  }, [user, activeRoom, myInfo.name, addNotification, pushToast]);

  // --- Notifications ---
  const markNotificationRead = useCallback(
    async (item: AppNotification) => {
      if (!user || !activeRoomId) return;
      if (item.readByUids.includes(user.uid)) return;
      const next = [...item.readByUids, user.uid].slice(-2);
      try {
        await updateDoc(doc(db, 'rooms', activeRoomId, 'notifications', item.id), {
          readByUids: next,
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `rooms/${activeRoomId}/notifications/${item.id}`
        );
      }
    },
    [user, activeRoomId]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user || !activeRoomId) return;
    const unread = notifications.filter((n) => !n.readByUids.includes(user.uid));
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.slice(0, 30).forEach((item) => {
      batch.update(doc(db, 'rooms', activeRoomId, 'notifications', item.id), {
        readByUids: [...item.readByUids, user.uid].slice(-2),
      });
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `rooms/${activeRoomId}/notifications`);
    }
  }, [user, activeRoomId, notifications]);

  // --- Profile & Room Settings ---
  const updateMyProfile = useCallback(
    async (displayName: string, nickname: string) => {
      if (!user) return;
      const cleanName = displayName.trim().slice(0, 60) || myDisplayName;
      const cleanNick = nickname.trim().slice(0, 40);
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: cleanName,
          nickname: cleanNick,
          updatedAt: serverTimestamp(),
        });
        if (activeRoom) {
          if (activeRoom.partner1Uid === user.uid) {
            await updateDoc(doc(db, 'rooms', activeRoom.id), {
              partner1Name: cleanName,
              partner1Nickname: cleanNick,
              partner1Photo: activeRoom.partner1Photo,
              updatedAt: serverTimestamp(),
            });
          } else if (activeRoom.partner2Uid === user.uid) {
            await updateDoc(doc(db, 'rooms', activeRoom.id), {
              partner2Name: cleanName,
              partner2Nickname: cleanNick,
              partner2Photo: activeRoom.partner2Photo,
              updatedAt: serverTimestamp(),
            });
          }
        }
        pushToast('Profile saved.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, activeRoom, myDisplayName, pushToast]
  );

  const updateRoomSettings = useCallback(
    async (title: string, anniversaryDate: string) => {
      if (!user || !activeRoom || activeRoom.ownerUid !== user.uid) return;
      const cleanTitle = title.trim().slice(0, 80) || 'Our Little World';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(anniversaryDate)) {
        pushToast('Please pick a valid anniversary date.', 'error');
        return;
      }
      try {
        await updateDoc(doc(db, 'rooms', activeRoom.id), {
          title: cleanTitle,
          anniversaryDate,
          updatedAt: serverTimestamp(),
        });
        pushToast('Couple space updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `rooms/${activeRoom.id}`);
      }
    },
    [user, activeRoom, pushToast]
  );

  const updateTheme = useCallback(
    async (theme: ThemeMode) => {
      if (!user || !profile) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          theme,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, profile]
  );

  const toggleBrowserNotifications = useCallback(async () => {
    if (!user || !profile) return;
    if (!('Notification' in window)) {
      pushToast('This browser does not support desktop notifications.', 'info');
      return;
    }
    const next = !profile.browserNotifications;
    if (next && Notification.permission === 'default') {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        pushToast('Browser notification permission was not granted.', 'info');
        return;
      }
    } else if (next && Notification.permission === 'denied') {
      pushToast('Notifications are blocked in your browser settings for this site.', 'error');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        browserNotifications: next,
        updatedAt: serverTimestamp(),
      });
      pushToast(next ? 'Browser alerts enabled.' : 'Browser alerts paused.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  }, [user, profile, pushToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  return {
    authReady,
    user,
    authError,
    setAuthError,
    profile,
    rooms,
    roomsLoaded,
    activeRoom,
    activeRoomId,
    setActiveRoomId,
    pendingInvites,
    sentInvites,
    urlRoomParam,
    myInfo,
    partnerInfo,
    notes,
    letters,
    reminders,
    reasons,
    bucketItems,
    memories,
    dailyAnswers,
    notifications,
    heroCustomization,
    featuredNoteCustomization,
    hasCustomMyAvatar: Boolean(
      myInfo.role === 'partner1' ? partner1AvatarCustom : partner2AvatarCustom
    ),
    partner1CustomPhoto: partner1AvatarCustom?.imageUrl || '',
    partner2CustomPhoto: partner2AvatarCustom?.imageUrl || '',
    hugBurst,
    createRoom,
    sendInvite,
    revokeInvite,
    acceptInvite,
    declineInvite,
    saveNote,
    toggleNoteFlag,
    deleteNote,
    createLetter,
    toggleLetterFavorite,
    markLetterOpened,
    toggleLetterReaction,
    deleteLetter,
    addReason,
    deleteReason,
    saveReminder,
    toggleReminderComplete,
    deleteReminder,
    saveBucketItem,
    toggleBucketItem,
    deleteBucketItem,
    addMemory,
    updateMemory,
    deleteMemory,
    saveHeroImage,
    resetHeroImage,
    saveFeaturedNote,
    clearFeaturedNote,
    saveMyAvatar,
    resetMyAvatar,
    submitDailyAnswer,
    sendVirtualHug,
    markNotificationRead,
    markAllNotificationsRead,
    updateMyProfile,
    updateRoomSettings,
    updateTheme,
    toggleBrowserNotifications,
    signOutUser,
  };
}
