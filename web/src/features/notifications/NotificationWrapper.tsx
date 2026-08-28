import { useNuiEvent } from '../../hooks/useNuiEvent';
import { toast, Toaster } from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import { Box, Center, createStyles, Group, keyframes, RingProgress, Stack, Text, ThemeIcon } from '@mantine/core';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import tinycolor from 'tinycolor2';
import type { NotificationProps } from '../../typings';
import MarkdownComponents from '../../config/MarkdownComponents';
import LibIcon from '../../components/LibIcon';
import Glass from '../../components/Glass';
import { useGlassStyle } from '../../hooks/useGlassStyle';
import { playNotificationSound } from '../../utils/notificationSound';
import { useConfig } from '../../providers/ConfigProvider';

// ── Animations ────────────────────────────────────────────────────────────────

const slideUp = keyframes({
  from: { opacity: 0, transform: 'translateY(20px) scale(0.95)' },
  to:   { opacity: 1, transform: 'translateY(0) scale(1)' },
});

const slideDown = keyframes({
  from: { opacity: 1, transform: 'translateY(0) scale(1)' },
  to:   { opacity: 0, transform: 'translateY(20px) scale(0.95)' },
});

const iconPop = keyframes({
  '0%':   { transform: 'scale(0) rotate(-45deg)', opacity: 0 },
  '70%':  { transform: 'scale(1.2) rotate(10deg)' },
  '100%': { transform: 'scale(1) rotate(0deg)', opacity: 1 },
});

// ── Ring progress constants ───────────────────────────────────────────────────

// size=28, thickness=2 → radius = (28-2)/2 = 13
const CIRCLE_RADIUS = 13;
const CIRCLE_CIRCUMFERENCE = CIRCLE_RADIUS * 2 * Math.PI;

const durationCircle = keyframes({
  '0%':   { strokeDasharray: `0, ${CIRCLE_CIRCUMFERENCE}` },
  '100%': { strokeDasharray: `${CIRCLE_CIRCUMFERENCE}, 0` },
});

// ── Styles ────────────────────────────────────────────────────────────────────

const useStyles = createStyles((_theme, { iconColor, glassStyle }: { iconColor: string; glassStyle: any }) => ({
  container: {
    minWidth: 190,
    maxWidth: 450,
    height: 'auto',
    backgroundColor: 'rgba(40, 61, 83, 0.63)',
    color: '#ffffff',
    padding: '9px 16px 9px 18px',
    borderRadius: 10,
    border: '1px solid rgba(255, 255, 255, 0.14)',
    fontFamily: "'Roboto', sans-serif",
    boxShadow: `0 6px 20px rgba(0, 0, 0, 0.7), 0 0 16px ${safeColorOperation(iconColor, 'setAlpha', 0.25, 'rgba(220, 20, 60, 0.25)')}`,
    pointerEvents: 'auto',
    overflow: 'hidden',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  // Left identity bar — carries the type color so the neutral glass body
  // doesn't need a full colored outline (borrowed from the original's
  // accent-bar treatment, scaled down for this compact pill).
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 4,
    background: `linear-gradient(180deg, ${safeColorOperation(iconColor, 'lighten', 12, iconColor)}, ${iconColor})`,
    boxShadow: `0 0 10px ${iconColor}`,
  },
  containerEntering: {
    animation: `${slideUp} 0.3s cubic-bezier(0.2, 0, 0, 1) forwards`,
  },
  containerExiting: {
    animation: `${slideDown} 0.3s cubic-bezier(0.2, 0, 0, 1) forwards`,
  },
  textStack: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 1,
  },
  title: {
    fontFamily: "'Roboto', sans-serif",
    fontWeight: 900,
    fontSize: 10.5,
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    lineHeight: 1.2,
  },
  description: {
    fontFamily: "'Roboto Mono', monospace",
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 1.35,
    '& p': {
      display: 'inline',
      margin: 0,
    },
  },
  // Kept from file 1: used when there is no title, description gets slightly
  // larger and brighter treatment to stand on its own.
  descriptionOnly: {
    fontFamily: "'Roboto Mono', monospace",
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 1.4,
    fontWeight: 600,
    '& p': {
      display: 'inline',
      margin: 0,
    },
  },
  // Kept from file 1: hover-revealed close button
  closeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    background: glassStyle.isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.15)',
    cursor: 'pointer',
    opacity: 0,
    transition: 'all 0.15s ease',
    zIndex: 3,
    '&:hover': {
      background: glassStyle.isDarkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.25)',
      transform: 'scale(1.1)',
      opacity: '1 !important',
    },
  },
}));

// ── Helper ────────────────────────────────────────────────────────────────────

const safeColorOperation = (
  color: string,
  operation: 'lighten' | 'darken' | 'setAlpha',
  value: number,
  fallback: string
): string => {
  try {
    const c = tinycolor(color);
    if (!c.isValid()) return fallback;
    switch (operation) {
      case 'lighten':  return c.lighten(value).toString();
      case 'darken':   return c.darken(value).toString();
      case 'setAlpha': return c.setAlpha(value).toString();
      default:         return fallback;
    }
  } catch {
    return fallback;
  }
};

// ── NotificationComponent ─────────────────────────────────────────────────────

const NotificationComponent: React.FC<{
  notification: NotificationProps;
  toastId: string;
  visible: boolean;
  position: string;
}> = ({ notification, toastId, visible, position }) => {
  // Kept from file 1: glass hook (available for future use / passed into styles)
  const glassStyle = useGlassStyle();
  // Kept from file 1: hover state drives the close button visibility
  const [isHovered, setIsHovered] = useState(false);

  const duration = notification.duration || 4000;

  let iconColor: string;
  if (!notification.iconColor) {
    switch (notification.type) {
      case 'error':   iconColor = '#DC143C'; break;
      case 'success': iconColor = '#003893'; break;
      case 'warning': iconColor = '#FFB01F'; break;
      default:        iconColor = '#003893'; break;
    }
  } else {
    const c = tinycolor(notification.iconColor);
    iconColor = c.isValid() ? c.toRgbString() : '#003893';
  }

  const { classes, cx } = useStyles({ iconColor, glassStyle });
  const { config } = useConfig();

  // Play a chime once when this toast first mounts (not on re-renders as it
  // transitions to exiting) — matches how react-hot-toast reuses the same
  // component instance for a given toast id across its lifecycle. Gated on
  // the notification_audio setting, same as the native sound in notify.lua.
  useEffect(() => {
    if (config.notificationAudio) playNotificationSound(notification.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Kept from file 1: stable callbacks
  const handleMouseEnter = useCallback(() => setIsHovered(true),  []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);
  const handleClose      = useCallback(() => toast.dismiss(toastId), [toastId]);

  // Kept from file 1: sanitise arbitrary style prop before spreading onto DOM
  const safeNotificationStyle = useMemo(() => {
    if (!notification.style || typeof notification.style !== 'object') return {};
    const sanitized: Record<string, any> = {};
    for (const [key, value] of Object.entries(notification.style)) {
      if (value !== null && value !== undefined && value !== '') {
        const s = String(value);
        if (s !== 'null' && s !== 'undefined' && s.length > 0) sanitized[key] = s;
      }
    }
    return sanitized;
  }, [notification.style]);

  return (
    <Box
      className={cx(classes.container, visible ? classes.containerEntering : classes.containerExiting)}
      style={{ ...safeNotificationStyle }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-toast-id={toastId}
    >
      {/* Left identity bar, colored per notification type */}
      <Box className={classes.accentBar} />

      {/* Kept from file 1: hover-revealed dismiss button */}
      <Box
        className={classes.closeButton}
        onClick={handleClose}
        style={{ opacity: isHovered ? 1 : 0 }}
      >
        <LibIcon icon="xmark" fontSize={9} color="white" />
      </Box>

      <Group noWrap spacing={14} align="center">
        {notification.icon && (
          <Center style={{ flexShrink: 0 }}>
            {notification.showDuration !== false ? (
              <RingProgress
                key={toastId}
                size={28}
                thickness={2}
                sections={[{ value: 100, color: safeColorOperation(iconColor, 'lighten', 20, iconColor) }]}
                // Kept from file 1: alignIcon prop support
                style={{ alignSelf: !notification.alignIcon || notification.alignIcon === 'center' ? 'center' : 'start' }}
                styles={{
                  root: {
                    '> svg > circle:nth-of-type(2)': {
                      animation: `${durationCircle} linear forwards reverse`,
                      animationDuration: `${duration}ms`,
                    },
                  },
                }}
                label={
                  <Center
                    sx={{
                      animation: `${iconPop} 0.4s ease forwards`,
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${iconColor}, ${safeColorOperation(iconColor, 'darken', 12, iconColor)})`,
                      border: '1px solid rgba(255, 255, 255, 0.35)',
                      boxShadow: `0 2px 6px ${safeColorOperation(iconColor, 'setAlpha', 0.5, iconColor)}`,
                    }}
                  >
                    <LibIcon icon={notification.icon} size="xs" style={{ color: '#ffffff' }} animation={notification.iconAnimation} />
                  </Center>
                }
              />
            ) : (
              // Kept from file 1: alignIcon prop support on plain icon too
              <Box
                sx={{ animation: `${iconPop} 0.4s ease forwards` }}
                style={{ alignSelf: !notification.alignIcon || notification.alignIcon === 'center' ? 'center' : 'start' }}
              >
                <LibIcon icon={notification.icon} size="sm" style={{ color: iconColor }} animation={notification.iconAnimation} />
              </Box>
            )}
          </Center>
        )}

        <Stack spacing={0} className={classes.textStack}>
          {notification.title && (
            <Text className={classes.title}>{notification.title}</Text>
          )}
          {notification.description && (
            <Box className={notification.title ? classes.description : classes.descriptionOnly}>
              <ReactMarkdown components={MarkdownComponents}>
                {notification.description}
              </ReactMarkdown>
            </Box>
          )}
        </Stack>
      </Group>
    </Box>
  );
};

// ── Notifications (root) ──────────────────────────────────────────────────────

const Notifications: React.FC = () => {
  // Kept from file 1: dedup tracking refs
  const recentNotifications = useRef<Map<string, number>>(new Map());
  const idCounter = useRef<number>(0);

  const generateSafeId = useCallback((data: NotificationProps): string => {
    if (data.id) return `${data.id}_${Date.now()}`;
    idCounter.current += 1;
    const contentHash = `${data.title || ''}_${data.description || ''}_${data.type || ''}`;
    return `notification_${contentHash.length}_${idCounter.current}_${Date.now()}`;
  }, []);

  const isDuplicateRecent = useCallback((data: NotificationProps): boolean => {
    if (!data.title && !data.description) return true;
    const contentKey = `${data.title || ''}_${data.description || ''}_${data.type || ''}`;
    const now = Date.now();
    const lastTime = recentNotifications.current.get(contentKey);
    if (lastTime && now - lastTime < 200) return true;
    recentNotifications.current.set(contentKey, now);
    for (const [key, time] of recentNotifications.current.entries()) {
      if (now - time > 5000) recentNotifications.current.delete(key);
    }
    return false;
  }, []);

  useNuiEvent<NotificationProps>('notify', (data) => {
    if (!data.title && !data.description) return;
    if (isDuplicateRecent(data)) return;

    const toastId = generateSafeId(data);
    const duration = data.duration || 4000;
    // In practice notify.lua always sets data.position before this ever
    // reaches the NUI (falling back to the ox:notificationPosition convar,
    // 'bottom-right' by default) — this is just the last-resort safety net.
    let position = data.position || 'bottom-center';

    // Kept from file 1: showDuration defaults to true
    data.showDuration = data.showDuration !== undefined ? data.showDuration : true;

    // Kept from file 1: backwards-compat position aliases
    switch (position) {
      case 'top':    position = 'top-center';    break;
      case 'bottom': position = 'bottom-center'; break;
    }

    // Kept from file 1: default icons per type (uses circle-xmark not triangle-exclamation for consistency)
    if (!data.icon) {
      switch (data.type) {
        case 'error':   data.icon = 'circle-xmark';       break;
        case 'success': data.icon = 'circle-check';       break;
        case 'warning': data.icon = 'circle-exclamation'; break;
        default:        data.icon = 'circle-info';        break;
      }
    }

    toast.custom(
      (t) => (
        <NotificationComponent
          notification={data}
          toastId={t.id}
          visible={t.visible}
          position={position}
        />
      ),
      {
        duration,
        position: position as any,
        id: toastId,
      }
    );
  });

  // Kept from file 1: Toaster containerStyle covers all four edges (top/left/bottom/right)
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: {
          background: 'transparent',
          boxShadow: 'none',
          padding: 0,
          margin: 0,
        },
      }}
      containerStyle={{
        top: 20,
        left: 20,
        bottom: 20,
        right: 20,
      }}
      gutter={10}
    />
  );
};

export default Notifications;
