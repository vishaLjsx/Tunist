import { useState } from 'react';
import { HiHeart, HiOutlineHeart } from 'react-icons/hi2';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

const LikeButton = ({ songId, className = 'h-5 w-5', alwaysVisible = false }) => {
  const { isLiked, toggleLike } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const liked = isLiked(songId);

  const onClick = async (e) => {
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const nowLiked = await toggleLike(songId);
      toast(nowLiked ? 'Added to Liked Songs' : 'Removed from Liked Songs');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
      title={liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
      className={`transition hover:scale-110 ${
        liked
          ? 'text-violet-400'
          : `text-neutral-400 hover:text-white ${alwaysVisible ? '' : 'opacity-0 group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100'}`
      }`}
    >
      {liked ? <HiHeart className={className} /> : <HiOutlineHeart className={className} />}
    </button>
  );
};

export default LikeButton;
