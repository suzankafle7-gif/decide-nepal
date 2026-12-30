export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_OPTION_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_COVER_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

/**
 * Normalizes legacy string options and rich object options into a uniform shape.
 */
export function normalizePollOptions(rawOptions) {
  if (!Array.isArray(rawOptions)) return [];
  return rawOptions.map((opt, idx) => {
    if (typeof opt === 'string') {
      return {
        id: `option-${idx}`,
        text: opt,
        image_url: null,
        votes: null,
      };
    }
    const rawVotes = opt?.votes;
    const parsedVotes =
      typeof rawVotes === 'number' && Number.isFinite(rawVotes)
        ? Math.max(0, rawVotes)
        : typeof rawVotes === 'string' && rawVotes.trim() !== '' && Number.isFinite(Number(rawVotes))
        ? Math.max(0, Number(rawVotes))
        : null;
    return {
      id: opt?.id || `option-${idx}`,
      text: opt?.text || `Option ${idx + 1}`,
      image_url: opt?.image_url || null,
      votes: parsedVotes,
    };
  });
}

/**
 * Resolves a stored poll_votes.option_id (either "0" or "option-0" or custom opt.id)
 * to its canonical 0-based string index ("0", "1", ...).
 */
export function resolveOptionIndex(rawOptions, optionId) {
  if (optionId === null || optionId === undefined) return null;
  const key = String(optionId);
  const normalized = normalizePollOptions(rawOptions);

  const exactIdx = normalized.findIndex((opt) => opt.id && String(opt.id) === key);
  if (exactIdx !== -1) return String(exactIdx);

  const prefixedIdx = normalized.findIndex((opt) => opt.id === `option-${key}`);
  if (prefixedIdx !== -1) return String(prefixedIdx);

  const asNum = Number(key);
  if (Number.isInteger(asNum) && asNum >= 0 && asNum < normalized.length) {
    return String(asNum);
  }

  return key;
}

/**
 * Reconciles per-option counts and total vote count from polls.options JSONB
 * (maintained by enforce_poll_vote_rules, including baseline seeded counts)
 * with fallback to poll_votes rows when option JSONB counts aren't populated.
 */
export function buildPollVoteTallies(rawOptions, voteRows = [], fallbackTotal = 0) {
  const normalized = normalizePollOptions(rawOptions);
  const rowCounts = {};
  let rowTotal = 0;

  if (Array.isArray(voteRows)) {
    voteRows.forEach((row) => {
      const idxKey = resolveOptionIndex(normalized, row?.option_id);
      if (idxKey !== null) {
        rowCounts[idxKey] = (rowCounts[idxKey] || 0) + 1;
        rowTotal += 1;
      }
    });
  }

  const hasJsonVotes = normalized.some((opt) => typeof opt.votes === 'number');
  if (hasJsonVotes) {
    const jsonCounts = {};
    let jsonTotal = 0;
    normalized.forEach((opt, idx) => {
      const v = typeof opt.votes === 'number' ? opt.votes : 0;
      jsonCounts[String(idx)] = v;
      jsonTotal += v;
    });

    if (jsonTotal >= rowTotal) {
      return {
        counts: jsonCounts,
        total: Math.max(jsonTotal, typeof fallbackTotal === 'number' ? fallbackTotal : 0),
      };
    }
  }

  return {
    counts: rowCounts,
    total: Math.max(rowTotal, typeof fallbackTotal === 'number' ? fallbackTotal : 0),
  };
}

export function hasOptionImages(options) {
  return options.some((opt) => Boolean(opt?.image_url));
}

/**
 * Computes consistent status and human-friendly countdown badge metadata.
 */
export function getPollStatus(poll) {
  const now = Date.now();
  const expiresMs = poll?.expires_at ? new Date(poll.expires_at).getTime() : null;
  const expiredByTime = Boolean(expiresMs && Number.isFinite(expiresMs) && expiresMs <= now);
  const isClosed = Boolean(poll?.is_closed || poll?.is_expired || expiredByTime);

  if (isClosed) {
    return {
      isClosed: true,
      label: 'Closed',
      tone: 'closed',
    };
  }

  if (expiresMs && Number.isFinite(expiresMs)) {
    const diffMs = expiresMs - now;
    const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
    const totalHours = Math.ceil(diffMs / 3600000);
    const totalDays = Math.ceil(diffMs / 86400000);

    if (totalMinutes < 60) {
      return {
        isClosed: false,
        label: `Closes in ${totalMinutes}m`,
        tone: 'urgent',
      };
    }
    if (totalHours < 24) {
      return {
        isClosed: false,
        label: `Closes in ${totalHours}h`,
        tone: totalHours <= 6 ? 'urgent' : 'countdown',
      };
    }
    return {
      isClosed: false,
      label: `Closes in ${totalDays}d`,
      tone: 'countdown',
    };
  }

  return {
    isClosed: false,
    label: 'Active',
    tone: 'active',
  };
}

/**
 * Client-side MIME type and byte-size validation for poll images.
 */
export function validatePollImage(file, maxBytes = MAX_OPTION_IMAGE_BYTES) {
  if (!file) return 'No file selected.';
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return 'Please choose a JPEG, PNG, or WebP image.';
  }
  if (file.size > maxBytes) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(0);
    return `Image is too large (${mb} MB). Maximum size is ${maxMb} MB.`;
  }
  return null;
}

/**
 * Compresses/resizes an image file via canvas for fast mobile uploads.
 */
export function compressPollImage(file, maxDimension = 1280) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { naturalWidth: width, naturalHeight: height } = img;
      if (!width || !height) {
        reject(new Error('Could not decode image dimensions.'));
        return;
      }

      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize image compressor.'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (webpBlob) => {
          if (webpBlob && webpBlob.type === 'image/webp') {
            resolve({ blob: webpBlob, mimeType: 'image/webp', ext: 'webp' });
            return;
          }
          canvas.toBlob(
            (jpegBlob) => {
              if (!jpegBlob) {
                reject(new Error('Failed to process image.'));
                return;
              }
              resolve({ blob: jpegBlob, mimeType: 'image/jpeg', ext: 'jpg' });
            },
            'image/jpeg',
            0.86
          );
        },
        'image/webp',
        0.86
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };

    img.src = objectUrl;
  });
}
