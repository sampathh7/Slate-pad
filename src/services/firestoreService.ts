import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs 
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import { SlateUser, StudentSessionDraft, StudentMistakeRecord } from '../types';

export const firestoreService = {
  // Save or update user profile
  async saveUserProfile(user: SlateUser): Promise<void> {
    // Only attempt direct client Firestore write if Firebase Auth is active and matches the user ID
    if (!auth.currentUser || auth.currentUser.uid !== user.id) {
      return;
    }

    const userDocPath = `users/${user.id}`;
    try {
      const userRef = doc(db, 'users', user.id);
      await setDoc(userRef, {
        uid: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar || 'owl',
        role: user.role || 'student',
        ageBracket: user.ageBracket || '8-9',
        stats: user.stats || {
          problemsAttempted: 0,
          problemsSolved: 0,
          streakDays: 1,
          masteryPoints: 0,
          savedDrawingsCount: 0,
          fixedMistakesCount: 0,
        },
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userDocPath);
    }
  },

  // Get user profile
  async getUserProfile(userId: string): Promise<SlateUser | null> {
    // Only query Firestore if authenticated matching user
    if (!auth.currentUser || auth.currentUser.uid !== userId) {
      return null;
    }

    const userDocPath = `users/${userId}`;
    try {
      const userRef = doc(db, 'users', userId);
      const snapshot = await getDoc(userRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        return {
          id: data.uid || userId,
          name: data.name,
          email: data.email,
          avatar: data.avatar,
          role: data.role,
          ageBracket: data.ageBracket,
          authProvider: 'google',
          stats: data.stats,
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
          lastLoginAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
        };
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userDocPath);
      return null;
    }
  },

  // Save chalkboard session
  async saveBoard(userId: string, session: StudentSessionDraft): Promise<void> {
    if (!auth.currentUser || auth.currentUser.uid !== userId) {
      return;
    }

    const boardDocPath = `users/${userId}/boards/${session.id}`;
    try {
      const boardRef = doc(db, 'users', userId, 'boards', session.id);
      await setDoc(boardRef, {
        id: session.id,
        userId: userId,
        title: session.name || 'Practice Session',
        topic: session.topic || 'General Practice',
        strokesCount: session.strokes?.length || 0,
        createdAt: new Date(session.timestamp || Date.now()).toISOString(),
        updatedAt: new Date(session.updatedAt || Date.now()).toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, boardDocPath);
    }
  },

  // Get user chalkboard sessions
  async getUserBoards(userId: string): Promise<StudentSessionDraft[]> {
    if (!auth.currentUser || auth.currentUser.uid !== userId) {
      return [];
    }

    const boardsPath = `users/${userId}/boards`;
    try {
      const boardsRef = collection(db, 'users', userId, 'boards');
      const snapshot = await getDocs(boardsRef);
      const boards: StudentSessionDraft[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        boards.push({
          id: data.id || d.id,
          name: data.title || 'Practice Session',
          topic: data.topic || 'General',
          timestamp: new Date(data.createdAt || Date.now()).getTime(),
          updatedAt: new Date(data.updatedAt || Date.now()).getTime(),
          dateFormatted: new Date(data.createdAt || Date.now()).toLocaleDateString(),
          strokes: [],
          questions: [],
          activeQuestion: '',
          ageBracket: '8-9',
          boardThemeId: 'slate',
          activeColor: '#FFFFFF',
          strokeWidth: 4,
        });
      });
      return boards;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, boardsPath);
      return [];
    }
  },

  // Save mistake item
  async saveMistake(userId: string, mistake: StudentMistakeRecord): Promise<void> {
    if (!auth.currentUser || auth.currentUser.uid !== userId) {
      return;
    }

    const mistakeDocPath = `users/${userId}/mistakes/${mistake.id}`;
    try {
      const mistakeRef = doc(db, 'users', userId, 'mistakes', mistake.id);
      await setDoc(mistakeRef, {
        id: mistake.id,
        userId: userId,
        question: mistake.question,
        topic: mistake.topic || 'General',
        status: mistake.status === 'fixed_and_mastered' ? 'fixed' : 'pending_fix',
        explanation: mistake.explanation || mistake.issue || '',
        timestamp: new Date(mistake.recordedAt || Date.now()).toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, mistakeDocPath);
    }
  },

  // Get user mistakes
  async getUserMistakes(userId: string): Promise<StudentMistakeRecord[]> {
    if (!auth.currentUser || auth.currentUser.uid !== userId) {
      return [];
    }

    const mistakesPath = `users/${userId}/mistakes`;
    try {
      const mistakesRef = collection(db, 'users', userId, 'mistakes');
      const snapshot = await getDocs(mistakesRef);
      const mistakes: StudentMistakeRecord[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        mistakes.push({
          id: data.id || d.id,
          topic: data.topic || 'General',
          question: data.question || '',
          mistakeText: '',
          issue: data.explanation || '',
          correction: '',
          explanation: data.explanation || '',
          originalScore: 0,
          status: data.status === 'fixed' ? 'fixed_and_mastered' : 'pending_fix',
          recordedAt: new Date(data.timestamp || Date.now()).getTime(),
          ageBracket: '8-9',
        });
      });
      return mistakes;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, mistakesPath);
      return [];
    }
  },
};
