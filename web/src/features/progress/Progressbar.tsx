import React from 'react';
import { Box, createStyles, Text, keyframes } from '@mantine/core';
import { motion } from 'framer-motion';
import { useNuiEvent } from '../../hooks/useNuiEvent';
import { fetchNui } from '../../utils/fetchNui';
import ScaleFade from '../../transitions/ScaleFade';
import type { ProgressbarProps } from '../../typings';
import { useGlassStyle } from '../../hooks/useGlassStyle';
import type { GlassStyle } from '../../hooks/useGlassStyle';

import { useSafeTheme } from '../../hooks/useSafeTheme';
import LibIcon from '../../components/LibIcon';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

const breathe = keyframes({
  '0%, 100%': {
    transform: 'scale(1)',
    opacity: 1,
  },
  '50%': {
    transform: 'scale(1.005)',
    opacity: 0.95,
  },
});

const slideInScale = keyframes({
  '0%': {
    transform: 'translateY(20px) scale(0.95)',
    opacity: 0,
  },
  '60%': {
    transform: 'translateY(-3px) scale(1.02)',
    opacity: 0.9,
  },
  '100%': {
    transform: 'translateY(0px) scale(1)',
    opacity: 1,
  },
});

const slideOutScale = keyframes({
  '0%': {
    transform: 'translateY(0px) scale(1)',
    opacity: 1,
  },
  '100%': {
    transform: 'translateY(20px) scale(0.95)',
    opacity: 0,
  },
});

const useStyles = createStyles((theme, { glass, safeThemeColor }: { glass: GlassStyle; safeThemeColor: string }) => {
  const themeColor = safeThemeColor;

  return ({
  wrapper: {
    width: '100%',
    height: '20%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    bottom: 0,
    position: 'absolute',
    padding: '0 20px',
  },
  // A compact glass card — icon, label and percentage in one row, with a
  // segmented "loading dots" track underneath instead of a solid fill bar.
  container: {
    width: 360,
    position: 'relative',
    fontFamily: 'Roboto',
    padding: '14px 18px',
    background: glass.isDarkMode ? `
      linear-gradient(135deg,
        rgba(45, 45, 45, 0.4) 0%,
        rgba(35, 35, 35, 0.3) 25%,
        rgba(40, 40, 40, 0.5) 50%,
        rgba(30, 30, 30, 0.6) 75%,
        rgba(38, 38, 38, 0.35) 100%
      ),
      linear-gradient(45deg,
        rgba(50, 50, 50, 0.3) 0%,
        rgba(42, 42, 42, 0.4) 50%,
        rgba(35, 35, 35, 0.5) 100%
      )
    ` : `
      linear-gradient(160deg,
        rgba(255, 255, 255, 0.08) 0%,
        rgba(255, 255, 255, 0.05) 50%,
        rgba(255, 255, 255, 0.07) 100%
      ),
      linear-gradient(20deg,
        rgba(255, 255, 255, 0.10) 0%,
        rgba(255, 255, 255, 0.12) 50%,
        rgba(255, 255, 255, 0.11) 100%
      )
    `,
    border: `1px solid ${glass.isDarkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.3)'}`,
    boxShadow: glass.isDarkMode ? `
      0 12px 40px rgba(0, 0, 0, 0.7),
      0 6px 20px rgba(0, 0, 0, 0.6),
      inset 0 1px 0 rgba(255, 255, 255, 0.1),
      inset 0 -1px 0 rgba(0, 0, 0, 0.4)
    ` : `
      0 12px 40px rgba(0, 0, 0, 0.5),
      0 6px 20px rgba(0, 0, 0, 0.4),
      inset 0 1px 0 rgba(255, 255, 255, 0.4),
      inset 0 -1px 0 rgba(0, 0, 0, 0.2)
    `,
    borderRadius: '16px',
    overflow: 'hidden',
    animation: `${breathe} 3s ease-in-out infinite`,
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: glass.isDarkMode ? `
        radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.06) 0%, transparent 50%),
        radial-gradient(circle at 70% 70%, rgba(255, 255, 255, 0.04) 0%, transparent 50%),
        radial-gradient(circle at 50% 20%, rgba(255, 255, 255, 0.03) 0%, transparent 40%)
      ` : `
        radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.12) 0%, transparent 50%),
        radial-gradient(circle at 70% 70%, rgba(255, 255, 255, 0.08) 0%, transparent 50%),
        radial-gradient(circle at 50% 20%, rgba(255, 255, 255, 0.06) 0%, transparent 40%)
      `,
      borderRadius: 'inherit',
      animation: `${breathe} 3s ease-in-out infinite`,
      zIndex: -1,
      pointerEvents: 'none',
    },
  },
  containerEntering: {
    animation: `${slideInScale} 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, ${breathe} 3s ease-in-out infinite 0.6s`,
  },
  containerExiting: {
    animation: `${slideOutScale} 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards`,
  },
  headerRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    position: 'relative',
    zIndex: 2,
  },
  // Clean circular icon badge — a solid accent circle, not a bordered tile.
  iconCircle: {
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    background: `radial-gradient(circle at 32% 28%, ${themeColor}, ${themeColor}CC 70%)`,
    boxShadow: `0 2px 10px ${themeColor}66, inset 0 1px 0 rgba(255, 255, 255, 0.3)`,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: '14.5px',
    fontWeight: 600,
    color: '#ffffff',
    textShadow: '0 1px 3px rgba(0, 0, 0, 0.6)',
    letterSpacing: '0.2px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  percentage: {
    flexShrink: 0,
    fontSize: '15px',
    fontWeight: 700,
    fontFamily: 'Roboto Mono',
    color: theme.colors.blue[3],
    textShadow: '0 1px 3px rgba(0, 0, 0, 0.6)',
    letterSpacing: '0.5px',
    minWidth: '38px',
    textAlign: 'right',
  },
  // A row of small rounded-pill segments — lit up left to right as it
  // fills, like LEDs on a loading dial.
  segmentTrack: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    marginTop: '12px',
    position: 'relative',
    zIndex: 2,
  },
  segment: {
    flex: 1,
    height: '7px',
    borderRadius: '3px',
    background: 'rgba(255, 255, 255, 0.08)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    transition: 'background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
  },
  });
});

// Small hex helpers to build the segment gradient (red at segment 0 fading
// to blue at the last segment), same approach used elsewhere in the app.
const hexToRgb = (hex: string) => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return match
    ? { r: parseInt(match[1], 16), g: parseInt(match[2], 16), b: parseInt(match[3], 16) }
    : { r: 220, g: 20, b: 60 };
};

const lerpColor = (from: string, to: string, t: number) => {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `rgb(${r}, ${g}, ${bl})`;
};

const SEGMENT_COUNT = 24;

// Ambient particles drifting inside the glass card itself (behind the icon,
// label and bar), not confined to the thin fill bar.
const ParticleSystem: React.FC = () => {
  const particles = React.useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.5 + 0.5,
      duration: Math.random() * 4 + 3,
      delay: Math.random() * 4,
      isRed: Math.random() > 0.5,
    }));
  }, []);

  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'hidden',
      pointerEvents: 'none',
      zIndex: 0,
    }}>
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          style={{
            position: 'absolute',
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            backgroundColor: particle.isRed ? '#DC143C' : '#003893',
            borderRadius: '50%',
            boxShadow: particle.isRed ? '0 0 5px #DC143C' : '0 0 5px #003893',
          }}
          animate={{
            y: [0, -14, -6, -18, 0],
            x: [0, 8, -4, 6, 0],
            opacity: [0.15, 0.55, 0.3, 0.5, 0.15],
            scale: [1, 1.2, 0.85, 1.1, 1],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

const Progressbar: React.FC = () => {
  const glass = useGlassStyle();
  const theme = useSafeTheme();
  const safeThemeColor = theme.colors?.[theme.primaryColor]?.[theme.fn?.primaryShade() ?? 8] ?? '#ef4444';
  const { classes, cx } = useStyles({ glass, safeThemeColor });
  const [visible, setVisible] = React.useState(false);
  const [label, setLabel] = React.useState('');
  const [duration, setDuration] = React.useState(0);
  const [icon, setIcon] = React.useState<IconProp>('clock');
  const [percentage, setPercentage] = React.useState(0);

  // Add cleanup for potential race conditions
  const cancelRef = React.useRef<boolean>(false);
  const startTimeRef = React.useRef<number>(0);
  const animationFrameRef = React.useRef<number>(0);

  // Update percentage in real-time, driving the segment track directly —
  // there's no separate CSS width-animation to sync with any more.
  const updatePercentage = React.useCallback(() => {
    if (!visible || cancelRef.current) return;

    const elapsed = Date.now() - startTimeRef.current;
    const currentPercentage = Math.min(Math.round((elapsed / duration) * 100), 100);

    setPercentage(currentPercentage);

    if (currentPercentage < 100) {
      animationFrameRef.current = requestAnimationFrame(updatePercentage);
    } else if (!cancelRef.current) {
      setVisible(false);
    }
  }, [visible, duration]);

  React.useEffect(() => {
    if (visible && duration > 0) {
      startTimeRef.current = Date.now();
      setPercentage(0);
      animationFrameRef.current = requestAnimationFrame(updatePercentage);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [visible, duration, updatePercentage]);

  useNuiEvent('progressCancel', () => {
    cancelRef.current = true;
    setVisible(false);
    setPercentage(0);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  });

  useNuiEvent<ProgressbarProps>('progress', (data) => {
    // Reset cancel flag and set new progress
    cancelRef.current = false;
    setVisible(true);
    setLabel(data.label);
    setDuration(data.duration);
    setIcon(data.icon || 'clock'); // Default to clock icon
    setPercentage(0);
  });

  const filledSegments = Math.round((percentage / 100) * SEGMENT_COUNT);
  const redAccent = theme.colors.red[8];
  const blueAccent = theme.colors.blue[8];

  return (
    <>
      <Box className={classes.wrapper}>
        <ScaleFade visible={visible} onExitComplete={() => fetchNui('progressComplete')}>
          <Box className={cx(classes.container)}>
            <ParticleSystem />

            <Box className={classes.headerRow}>
              <Box className={classes.iconCircle}>
                <LibIcon icon={icon} size="sm" style={{ color: '#ffffff' }} />
              </Box>
              {label && <Text className={classes.label}>{label}</Text>}
              <Text className={classes.percentage}>{percentage}%</Text>
            </Box>

            <Box className={classes.segmentTrack}>
              {Array.from({ length: SEGMENT_COUNT }, (_, i) => {
                const isFilled = i < filledSegments;
                const segmentColor = lerpColor(redAccent, blueAccent, i / (SEGMENT_COUNT - 1));

                return (
                  <Box
                    key={i}
                    className={classes.segment}
                    style={
                      isFilled
                        ? {
                            background: segmentColor,
                            borderColor: segmentColor,
                            boxShadow: `0 0 6px ${segmentColor}`,
                          }
                        : undefined
                    }
                  />
                );
              })}
            </Box>
          </Box>
        </ScaleFade>
      </Box>
    </>
  );
};

export default Progressbar;
