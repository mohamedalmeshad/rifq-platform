import { useCallback, useEffect, useRef, useState } from 'react';

const pickSupportedAudioMime = () => {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
  ];
  for (const c of candidates) {
    if (window.MediaRecorder.isTypeSupported?.(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
};

export const useLiveAudioRecorder = (resetDependencyKey) => {
  const [recorderPhase, setRecorderPhase] = useState('READY'); // READY | RECORDING | PAUSED | REVIEW
  const [micTestedOk, setMicTestedOk] = useState(false);
  const [micError, setMicError] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [draftBlobUrl, setDraftBlobUrl] = useState(null);
  const [draftExt, setDraftExt] = useState('webm');

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const draftBlobUrlRef = useRef(null);
  const draftBlobSubmittedRef = useRef(false);

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const stopMediaTracks = useCallback(() => {
    stopTimer();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore teardown stop error
      }
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, [stopTimer]);

  const revokeUnsubmittedDraftBlob = useCallback(() => {
    if (draftBlobUrlRef.current && !draftBlobSubmittedRef.current) {
      URL.revokeObjectURL(draftBlobUrlRef.current);
    }
    draftBlobUrlRef.current = null;
  }, []);

  const resetAll = useCallback(() => {
    stopMediaTracks();
    revokeUnsubmittedDraftBlob();
    draftBlobSubmittedRef.current = false;
    setDraftBlobUrl(null);
    setRecordingSeconds(0);
    setRecorderPhase('READY');
    setMicTestedOk(false);
    setMicError('');
  }, [revokeUnsubmittedDraftBlob, stopMediaTracks]);

  useEffect(() => {
    resetAll();
  }, [resetAll, resetDependencyKey]);

  useEffect(() => {
    return () => {
      stopMediaTracks();
      revokeUnsubmittedDraftBlob();
    };
  }, [revokeUnsubmittedDraftBlob, stopMediaTracks]);

  const startTimer = useCallback(() => {
    stopTimer();
    timerIntervalRef.current = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  }, [stopTimer]);

  const testMicrophone = useCallback(async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setMicError('متصفحك الحالي لا يدعم التسجيل الصوتي المباشر. يرجى استخدام متصفح حديث.');
      return;
    }

    try {
      const testStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      testStream.getTracks().forEach((track) => track.stop());
      setMicTestedOk(true);
    } catch {
      setMicTestedOk(false);
      setMicError(
        'تعذّر الوصول إلى الميكروفون. يرجى السماح للمتصفح بصلاحية الميكروفون ثم المحاولة مرة أخرى.'
      );
    }
  }, []);

  const startRecording = useCallback(async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setMicError('متصفحك الحالي لا يدعم التسجيل الصوتي المباشر.');
      return;
    }

    try {
      stopMediaTracks();
      revokeUnsubmittedDraftBlob();
      draftBlobSubmittedRef.current = false;
      setDraftBlobUrl(null);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicTestedOk(true);

      const { mimeType, ext } = pickSupportedAudioMime();
      setDraftExt(ext);
      audioChunksRef.current = [];

      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          draftBlobUrlRef.current = url;
          setDraftBlobUrl(url);
          setRecorderPhase('REVIEW');
        } else {
          setRecorderPhase('READY');
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      recorder.start(250);
      setRecorderPhase('RECORDING');
      startTimer();
    } catch {
      setMicError(
        'تعذّر بدء التسجيل الصوتي. يرجى التحقق من توصيل الميكروفون ومنح الصلاحية للمتصفح.'
      );
    }
  }, [revokeUnsubmittedDraftBlob, startTimer, stopMediaTracks]);

  const togglePauseResume = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      stopTimer();
      setRecorderPhase('PAUSED');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      startTimer();
      setRecorderPhase('RECORDING');
    }
  }, [startTimer, stopTimer]);

  const finishForReview = useCallback(() => {
    stopTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }, [stopTimer]);

  const resetRecording = useCallback(() => {
    stopMediaTracks();
    revokeUnsubmittedDraftBlob();
    draftBlobSubmittedRef.current = false;
    setDraftBlobUrl(null);
    setRecordingSeconds(0);
    setRecorderPhase('READY');
  }, [revokeUnsubmittedDraftBlob, stopMediaTracks]);

  const markBlobHandedOff = useCallback(() => {
    draftBlobSubmittedRef.current = true;
    draftBlobUrlRef.current = null;
    setDraftBlobUrl(null);
  }, []);

  return {
    recorderPhase,
    micTestedOk,
    micError,
    recordingSeconds,
    draftBlobUrl,
    draftExt,
    testMicrophone,
    startRecording,
    togglePauseResume,
    finishForReview,
    resetRecording,
    resetAll,
    markBlobHandedOff,
  };
};
