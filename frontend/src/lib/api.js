const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export async function uploadVideo(file, onProgress) {
  const formData = new FormData();
  formData.append('video', file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}/api/video/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || 'Upload failed'));
      } catch {
        reject(new Error('Invalid server response'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(formData);
  });
}

export async function startConversion({ filename, mode, isPaid }) {
  const res = await fetch(`${BASE}/api/video/convert`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(isPaid ? { 'x-user-tier': 'paid' } : {}),
    },
    body: JSON.stringify({ filename, mode }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Conversion failed to start');
  }
  return res.json();
}

export function subscribeToProgress(jobId, onUpdate) {
  const es = new EventSource(`${BASE}/api/video/progress/${jobId}`);
  es.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data);
      onUpdate(data);
      if (data.status === 'done' || data.status === 'error') es.close();
    } catch (_) {}
  };
  es.onerror = () => {
    onUpdate({ status: 'error', error: 'Lost connection to server' });
    es.close();
  };
  return () => es.close();
}

export function getDownloadUrl(outputFilename) {
  return `${BASE}/outputs/${outputFilename}`;
}

export async function cleanupJob(jobId) {
  await fetch(`${BASE}/api/video/cleanup/${jobId}`, { method: 'DELETE' });
}
