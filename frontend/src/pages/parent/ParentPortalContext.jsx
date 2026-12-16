import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Outlet } from 'react-router-dom';
import { isRequestCanceled } from '../../api/axiosClient';
import { parentApi } from '../../api/parentApi';
import { ChildSwitcherBar as BaseChildSwitcherBar } from '../../components/parent/ChildSwitcherBar';
import { resolveArabicApiError } from '../../utils/formatters';

const ParentPortalContext = createContext(null);
const CHILD_SELECTION_KEY = 'rifq_parent_selected_child';

export const ParentPortalProvider = ({ children: reactChildren }) => {
  const abortRef = useRef(null);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [childrenError, setChildrenError] = useState('');
  const [childrenList, setChildrenList] = useState([]);
  const [selectedChildId, setSelectedChildIdState] = useState(() => {
    try {
      return sessionStorage.getItem(CHILD_SELECTION_KEY) || 'ALL';
    } catch {
      return 'ALL';
    }
  });

  const setSelectedChildId = useCallback((nextId) => {
    setSelectedChildIdState(nextId);
    try {
      sessionStorage.setItem(CHILD_SELECTION_KEY, String(nextId));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshChildren = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoadingChildren(true);
    setChildrenError('');

    try {
      const rawChildren = await parentApi.listMyChildren({ signal });
      if (signal.aborted) return;

      const enriched = await Promise.all(
        rawChildren.map(async (child) => {
          try {
            const detail = await parentApi.getChildProfile(child.studentId, { signal });
            const groupsMap = new Map();
            if (detail?.primaryGroupId && typeof detail.primaryGroupId === 'object') {
              groupsMap.set(String(detail.primaryGroupId._id), detail.primaryGroupId);
            }
            for (const sec of detail?.secondaryGroupIds || []) {
              if (sec && typeof sec === 'object' && sec._id) {
                groupsMap.set(String(sec._id), sec);
              }
            }
            return {
              ...child,
              enrolledGroups: [...groupsMap.values()],
            };
          } catch (innerErr) {
            if (isRequestCanceled(innerErr)) throw innerErr;
            const fallbackGroups = child.primaryGroupId
              ? [
                  {
                    _id: child.primaryGroupId,
                    name: child.primaryGroup || 'الحلقة الأساسية',
                    trackType: 'QURAN_MEMORIZATION',
                  },
                ]
              : [];
            return {
              ...child,
              enrolledGroups: fallbackGroups,
            };
          }
        })
      );

      if (signal.aborted) return;

      setChildrenList(enriched);
      setSelectedChildIdState((prev) => {
        if (prev === 'ALL') return 'ALL';
        const exists = enriched.some((c) => String(c.studentId) === String(prev));
        return exists ? prev : 'ALL';
      });
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setChildrenError(
        resolveArabicApiError(err, 'تعذّر تحميل بيانات الأبناء المرتبطين بالحساب.')
      );
    } finally {
      if (!signal.aborted) {
        setLoadingChildren(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshChildren();
    return () => {
      abortRef.current?.abort();
    };
  }, [refreshChildren]);

  const effectiveSelectedId = useMemo(() => {
    if (selectedChildId === 'ALL') return 'ALL';
    return childrenList.some((c) => String(c.studentId) === String(selectedChildId))
      ? selectedChildId
      : 'ALL';
  }, [childrenList, selectedChildId]);

  const visibleChildren = useMemo(() => {
    if (effectiveSelectedId === 'ALL') return childrenList;
    const match = childrenList.find(
      (c) => String(c.studentId) === String(effectiveSelectedId)
    );
    return match ? [match] : childrenList;
  }, [childrenList, effectiveSelectedId]);

  const selectedChild = useMemo(() => {
    if (effectiveSelectedId === 'ALL') return null;
    return (
      childrenList.find((c) => String(c.studentId) === String(effectiveSelectedId)) ||
      null
    );
  }, [childrenList, effectiveSelectedId]);

  const value = useMemo(
    () => ({
      loadingChildren,
      childrenError,
      childrenList,
      visibleChildren,
      selectedChild,
      selectedChildId: effectiveSelectedId,
      setSelectedChildId,
      refreshChildren,
    }),
    [
      childrenError,
      childrenList,
      effectiveSelectedId,
      loadingChildren,
      refreshChildren,
      selectedChild,
      setSelectedChildId,
      visibleChildren,
    ]
  );

  return (
    <ParentPortalContext.Provider value={value}>
      {reactChildren || <Outlet />}
    </ParentPortalContext.Provider>
  );
};

export const useParentPortal = () => useContext(ParentPortalContext);

export const ChildSwitcherBar = () => {
  const ctx = useParentPortal();
  if (!ctx) return null;
  return (
    <BaseChildSwitcherBar
      childrenList={ctx.childrenList}
      selectedChildId={ctx.selectedChildId}
      onSelectChild={ctx.setSelectedChildId}
      loading={ctx.loadingChildren}
    />
  );
};
