import { useRef } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import pebblesPenguin from '../assets/images/avatars/pebbles_penguin.png';
import zuriProtea from '../assets/images/avatars/zuri_protea.png';
import kikiSugarbird from '../assets/images/avatars/kiki_sugarbird.png';
import thandiBlueCrane from '../assets/images/avatars/thandi_blue_crane.png';
import bokkieSpringbok from '../assets/images/avatars/bokkie_springbok.png';
import nalaStrelitzia from '../assets/images/avatars/nala_strelitzia.png';
import ziggyZebra from '../assets/images/avatars/ziggy_zebra.png';
import timonMeerkat from '../assets/images/avatars/timon_meerkat.png';
import simbaLeopard from '../assets/images/avatars/simba_leopard.png';
import { UserSaShieldAvatar } from './BotanicalIllustrations';

export type ProfileAvatarId =
  | 'pebbles'
  | 'zuri'
  | 'kiki'
  | 'thandi'
  | 'bokkie'
  | 'nala'
  | 'ziggy'
  | 'timon'
  | 'simba';

export interface ProfileAvatarOption {
  id: ProfileAvatarId;
  name: string;
  src: string;
}

export const PROFILE_AVATARS: readonly ProfileAvatarOption[] = [
  { id: 'pebbles', name: 'Pebbles', src: pebblesPenguin },
  { id: 'zuri', name: 'Zuri', src: zuriProtea },
  { id: 'kiki', name: 'Kiki', src: kikiSugarbird },
  { id: 'thandi', name: 'Thandi', src: thandiBlueCrane },
  { id: 'bokkie', name: 'Bokkie', src: bokkieSpringbok },
  { id: 'nala', name: 'Nala', src: nalaStrelitzia },
  { id: 'ziggy', name: 'Ziggy', src: ziggyZebra },
  { id: 'timon', name: 'Timon', src: timonMeerkat },
  { id: 'simba', name: 'Simba', src: simbaLeopard },
] as const;

export const DEFAULT_PROFILE_AVATAR_ID: ProfileAvatarId = 'simba';
export const PROFILE_AVATAR_STORAGE_KEY = 'finflow_profile_avatar';

const VALID_AVATAR_IDS = new Set<string>(PROFILE_AVATARS.map((item) => item.id));

export function isProfileAvatarId(value: unknown): value is ProfileAvatarId {
  return typeof value === 'string' && VALID_AVATAR_IDS.has(value);
}

export function getProfileAvatar(id: ProfileAvatarId): ProfileAvatarOption {
  return PROFILE_AVATARS.find((item) => item.id === id) ?? PROFILE_AVATARS[8];
}

export function loadStoredProfileAvatar(): ProfileAvatarId {
  try {
    const raw = localStorage.getItem(PROFILE_AVATAR_STORAGE_KEY);
    if (isProfileAvatarId(raw)) {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PROFILE_AVATAR_ID;
}

export function saveStoredProfileAvatar(id: ProfileAvatarId): void {
  try {
    localStorage.setItem(PROFILE_AVATAR_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function ProfileAvatarBadge({
  avatarId,
  initials,
  className = 'w-10 h-10',
}: {
  avatarId?: ProfileAvatarId | null;
  initials: string;
  className?: string;
}) {
  if (!avatarId || !isProfileAvatarId(avatarId)) {
    return <UserSaShieldAvatar initials={initials} />;
  }
  const avatar = getProfileAvatar(avatarId);
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full ${className}`}
      title={avatar.name}
    >
      <img
        src={avatar.src}
        alt={avatar.name}
        draggable={false}
        className="w-full h-full object-contain select-none drop-shadow-[0_3px_8px_rgba(31,81,63,0.22)]"
      />
    </span>
  );
}

export function ProfileAvatarPicker({
  selectedId,
  onSelect,
  variant = 'settings',
}: {
  selectedId: ProfileAvatarId;
  onSelect: (id: ProfileAvatarId) => void;
  variant?: 'signup' | 'settings';
}) {
  const selected = getProfileAvatar(selectedId);

  if (variant === 'signup') {
    const selectedIndex = Math.max(
      0,
      PROFILE_AVATARS.findIndex((item) => item.id === selected.id)
    );
    const total = PROFILE_AVATARS.length;
    const prevAvatar = PROFILE_AVATARS[(selectedIndex - 1 + total) % total];
    const nextAvatar = PROFILE_AVATARS[(selectedIndex + 1) % total];
    const touchStartXRef = useRef<number | null>(null);

    const stepAvatar = (delta: -1 | 1) => {
      const nextIdx = (selectedIndex + delta + total) % total;
      onSelect(PROFILE_AVATARS[nextIdx].id);
    };

    return (
      <div
        data-testid="signup-avatar-picker"
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > 8 || Math.abs(e.deltaY) > 8) {
            e.preventDefault();
            stepAvatar((e.deltaX || e.deltaY) > 0 ? 1 : -1);
          }
        }}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          const endX = e.changedTouches[0]?.clientX;
          if (startX !== null && typeof endX === 'number' && Math.abs(endX - startX) > 24) {
            stepAvatar(endX < startX ? 1 : -1);
          }
          touchStartXRef.current = null;
        }}
        className="rounded-2xl border border-[var(--rv-border)] bg-[var(--rv-surface)]/80 px-3 py-2.5 space-y-2 select-none"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-display font-bold text-[var(--rv-ink-muted)]">
            Profile picture
          </span>
          <span
            data-testid="signup-avatar-selected-name"
            className="text-xs font-display font-extrabold text-[#1F513F]"
          >
            {selected.name}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Choose profile picture"
          className="flex items-center justify-between gap-2"
        >
          <button
            type="button"
            aria-label="Previous profile picture"
            data-testid="avatar-prev-btn"
            onClick={() => stepAvatar(-1)}
            className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] inline-flex items-center justify-center hover:bg-[#1F513F] hover:text-[#FFFDF8] hover:border-[#1F513F] transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
          </button>

          <div className="flex items-center justify-center gap-3 flex-1">
            <button
              type="button"
              aria-label={prevAvatar.name}
              onClick={() => onSelect(prevAvatar.id)}
              className="w-10 h-10 rounded-full p-0.5 opacity-45 hover:opacity-80 scale-90 hover:scale-95 transition-all cursor-pointer shrink-0"
            >
              <img
                src={prevAvatar.src}
                alt={prevAvatar.name}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={true}
              aria-label={selected.name}
              data-testid={`avatar-option-${selected.id}`}
              onClick={() => stepAvatar(1)}
              className="relative w-16 h-16 rounded-full p-1 bg-[var(--rv-surface-elevated)] ring-2 ring-[#1F513F] ring-offset-2 ring-offset-[var(--rv-surface)] shadow-sm transition-all duration-200 cursor-pointer shrink-0"
            >
              <img
                src={selected.src}
                alt={selected.name}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1F513F] text-[#FFFDF8] border border-[#FFFDF8] flex items-center justify-center shadow-sm"
              >
                <Check className="w-2.5 h-2.5" strokeWidth={3} />
              </span>
            </button>

            <button
              type="button"
              aria-label={nextAvatar.name}
              onClick={() => onSelect(nextAvatar.id)}
              className="w-10 h-10 rounded-full p-0.5 opacity-45 hover:opacity-80 scale-90 hover:scale-95 transition-all cursor-pointer shrink-0"
            >
              <img
                src={nextAvatar.src}
                alt={nextAvatar.name}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
            </button>
          </div>

          <button
            type="button"
            aria-label="Next profile picture"
            data-testid="avatar-next-btn"
            onClick={() => stepAvatar(1)}
            className="w-8 h-8 rounded-full border border-[var(--rv-border)] bg-[var(--rv-surface-elevated)] text-[var(--rv-ink)] inline-flex items-center justify-center hover:bg-[#1F513F] hover:text-[#FFFDF8] hover:border-[#1F513F] transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1 pt-0.5">
          {PROFILE_AVATARS.map((avatar) => {
            const active = avatar.id === selected.id;
            return (
              <button
                key={avatar.id}
                type="button"
                aria-label={`Select ${avatar.name}`}
                onClick={() => onSelect(avatar.id)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  active ? 'w-4 bg-[#1F513F]' : 'w-1.5 bg-[var(--rv-border)] hover:bg-[#1F513F]/50'
                }`}
              />
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="settings-avatar-picker"
      className="flex flex-col lg:flex-row lg:items-center justify-between gap-5"
    >
      {/* Selected Avatar Preview + Character Name */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="relative w-20 h-20 rounded-full p-1 bg-[var(--rv-surface)] border border-[var(--rv-border)] flex items-center justify-center shadow-[0_8px_18px_-10px_rgba(31,81,63,0.35)]">
          <img
            src={selected.src}
            alt={selected.name}
            draggable={false}
            className="w-full h-full object-contain select-none"
          />
        </div>
        <div>
          <p className="text-[11px] font-mono-num font-bold uppercase tracking-[0.12em] text-[#1F513F]">
            Profile Picture
          </p>
          <h3
            data-testid="settings-avatar-selected-name"
            className="font-display text-xl font-extrabold text-[var(--rv-ink)] leading-tight mt-0.5"
          >
            {selected.name}
          </h3>
          <p className="text-xs text-[var(--rv-ink-muted)] mt-0.5">
            Tap any character to switch your avatar.
          </p>
        </div>
      </div>

      {/* 9 Clean Text-Free Circular Avatars */}
      <div
        role="radiogroup"
        aria-label="Choose profile picture"
        className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-9 gap-3"
      >
        {PROFILE_AVATARS.map((avatar) => {
          const isSelected = avatar.id === selectedId;
          return (
            <button
              key={avatar.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={avatar.name}
              data-testid={`settings-avatar-option-${avatar.id}`}
              onClick={() => onSelect(avatar.id)}
              className={`group relative mx-auto w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full p-0.5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F513F] ${
                isSelected
                  ? 'ring-2 ring-[#1F513F] ring-offset-2 ring-offset-[var(--rv-surface-elevated)] scale-105'
                  : 'opacity-85 hover:opacity-100 hover:scale-105'
              }`}
            >
              <img
                src={avatar.src}
                alt={avatar.name}
                draggable={false}
                className="w-full h-full object-contain select-none"
              />
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1F513F] text-[#FFFDF8] border-2 border-[#FFFDF8] flex items-center justify-center shadow-sm"
                >
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
