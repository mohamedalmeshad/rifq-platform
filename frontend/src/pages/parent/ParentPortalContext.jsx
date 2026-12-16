import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Outlet } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

const ParentPortalContext = createContext(null);
const CHILD_SELECTION_KEY = 'rifq_parent_selected_child';

export const ParentPortalProvider = ({ children: reactChildren }) => {
  const [loadingChildren, setLoadingChildren] = useState(true);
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
    setLoadingChildren(true);
    try {
      const res = await axiosClient.get('/parents/me/children');
      const rawChildren = Array.isArray(res.data?.data) ? res.data.data : [];

      const enriched = await Promise.all(
        rawChildren.map(async (child) => {
          try {
            const detailRes = await axiosClient.get(`/students/${child.studentId}`);
            const detail = detailRes.data?.data;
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
          } catch {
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

      setChildrenList(enriched);
      setSelectedChildIdState((prev) => {
        if (prev === 'ALL') return 'ALL';
        const exists = enriched.some((c) => String(c.studentId) === String(prev));
        return exists ? prev : 'ALL';
      });
    } catch {
      setChildrenList([]);
    } finally {
      setLoadingChildren(false);
    }
  }, []);

  useEffect(() => {
    refreshChildren();
  }, [refreshChildren]);

  const visibleChildren = useMemo(() => {
    if (selectedChildId === 'ALL') return childrenList;
    const match = childrenList.find((c) => String(c.studentId) === String(selectedChildId));
    return match ? [match] : childrenList;
  }, [childrenList, selectedChildId]);

  const selectedChild = useMemo(() => {
    if (selectedChildId === 'ALL') return null;
    return childrenList.find((c) => String(c.studentId) === String(selectedChildId)) || null;
  }, [childrenList, selectedChildId]);

  const value = useMemo(
    () => ({
      loadingChildren,
      childrenList,
      visibleChildren,
      selectedChild,
      selectedChildId,
      setSelectedChildId,
      refreshChildren,
    }),
    [
      childrenList,
      loadingChildren,
      refreshChildren,
      selectedChild,
      selectedChildId,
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
  if (!ctx || ctx.loadingChildren || ctx.childrenList.length === 0) return null;

  const { childrenList, selectedChildId, setSelectedChildId } = ctx;

  return (
    <div
      className="flex items-center flex-wrap gap-2"
      role="tablist"
      aria-label="اختيار الابن للمتابعة"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedChildId === 'ALL'}
        onClick={() => setSelectedChildId('ALL')}
        className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors ${
          selectedChildId === 'ALL'
            ? 'bg-[#0D7A5F] text-white border-[#0D7A5F]'
            : 'bg-white text-[#475569] border-[#E3EAE6] hover:bg-[#F8FAF9]'
        }`}
      >
        كل الأبناء
      </button>

      {childrenList.map((child) => {
        const isActive = String(selectedChildId) === String(child.studentId);
        return (
          <button
            key={child.studentId}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => setSelectedChildId(String(child.studentId))}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors ${
              isActive
                ? 'bg-[#0D7A5F] text-white border-[#0D7A5F]'
                : 'bg-white text-[#475569] border-[#E3EAE6] hover:bg-[#F8FAF9]'
            }`}
          >
            {child.fullName}
          </button>
        );
      })}
    </div>
  );
};
