const STORAGE_PREFIX = 'rifq_session_submissions_';
const liveBlobByAssignment = new Map();
const liveBlobByContent = new Map();

const getStorageKey = (studentId) => `${STORAGE_PREFIX}${studentId || 'current'}`;

export const getStudentSessionSubmissions = (studentId) => {
  if (!studentId || typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(getStorageKey(studentId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

export const saveStudentSessionSubmission = ({
  studentId,
  assignmentId,
  submission,
  blobUrl = null,
}) => {
  if (!studentId || !assignmentId) return;

  if (blobUrl) {
    liveBlobByAssignment.set(String(assignmentId), blobUrl);
    if (submission?.submissionContent) {
      liveBlobByContent.set(String(submission.submissionContent), blobUrl);
    }
  }

  if (typeof window === 'undefined') return;
  try {
    const current = getStudentSessionSubmissions(studentId);
    current[String(assignmentId)] = {
      ...submission,
      assignmentId: String(assignmentId),
    };
    sessionStorage.setItem(getStorageKey(studentId), JSON.stringify(current));
  } catch {
    // Ignore storage quota issues
  }
};

export const markAssignmentAlreadySubmitted = ({ studentId, assignmentId }) => {
  if (!studentId || !assignmentId || typeof window === 'undefined') return;
  try {
    const current = getStudentSessionSubmissions(studentId);
    if (!current[String(assignmentId)]) {
      current[String(assignmentId)] = {
        assignmentId: String(assignmentId),
        alreadySubmittedPrior: true,
      };
      sessionStorage.setItem(getStorageKey(studentId), JSON.stringify(current));
    }
  } catch {
    // Ignore storage quota issues
  }
};

export const getCachedLiveAudioBlobUrl = ({ assignmentId = null, submissionContent = null } = {}) => {
  if (assignmentId && liveBlobByAssignment.has(String(assignmentId))) {
    return liveBlobByAssignment.get(String(assignmentId));
  }
  if (submissionContent && liveBlobByContent.has(String(submissionContent))) {
    return liveBlobByContent.get(String(submissionContent));
  }
  return null;
};
