import React from 'react';
import { createStyles, keyframes, Stack, Text, Box } from '@mantine/core';
import { motion, useMotionValue, useTransform, animate, useMotionValueEvent } from 'framer-motion';
import { useNuiEvent } from '../../hooks/useNuiEvent';
import { fetchNui } from '../../utils/fetchNui';
import ScaleFade from '../../transitions/ScaleFade';
import type { CircleProgressbarProps } from '../../typings';
import { useGlassStyle } from '../../hooks/useGlassStyle';
import type { GlassStyle } from '../../hooks/useGlassStyle';

import { useSafeTheme } from '../../hooks/useSafeTheme';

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
    transform: 'translateY(20px) scale(0.9)',
    opacity: 0,
  },
  '60%': {
    transform: 'translateY(-5px) scale(1.05)',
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
    transform: 'translateY(20px) scale(0.9)',
    opacity: 0,
  },
});

// Small hex->rgba helper for the accent glow, same approach used by the
// skill check widget this badge is now matched to.
const hexToRgba = (hex: string, alpha: number) => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return `rgba(220, 20, 60, ${alpha})`;
  const r = parseInt(match[1], 16);
  const g = parseInt(match[2], 16);
  const b = parseInt(match[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const CircularParticleSystem: React.FC = () => {
  const particles = React.useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      angle: (i / 30) * 360,
      radius: 30 + Math.random() * 15, // Downscaled particle dispersion boundary for a 90px frame
      size: Math.random() * 2 + 0.5,
      duration: Math.random() * 4 + 3,
      delay: Math.random() * 2,
      isThemeColor: Math.random() > 0.5,
    }));
  }, []);

  return (
    <div style={{
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: 100,
      height: 100,
      pointerEvents: 'none'
    }}>
      {particles.map((particle) => {
        const x = Math.cos((particle.angle * Math.PI) / 180) * particle.radius;
        const y = Math.sin((particle.angle * Math.PI) / 180) * particle.radius;

        return (
          <motion.div
            key={particle.id}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: `${particle.size}px`,
              height: `${particle.size}px`,
              backgroundColor: particle.isThemeColor ? '#DC143C' : 'rgba(255, 255, 255, 0.8)',
              borderRadius: '50%',
              boxShadow: particle.isThemeColor
                ? '0 0 6px #DC143C'
                : '0 0 4px rgba(255, 255, 255, 0.6)',
            }}
            animate={{
              x: [x, x + 8, x - 4, x + 6, x],
              y: [y, y - 12, y + 6, y - 10, y],
              opacity: [0.3, 0.9, 0.5, 0.8, 0.3],
              scale: [1, 1.3, 0.8, 1.2, 1],
            }}
            transition={{
              duration: particle.duration,
              delay: particle.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        );
      })}
    </div>
  );
};

const useStyles = createStyles((theme, { position, glass }: { position: 'middle' | 'bottom'; duration: number; glass: GlassStyle }) => {
  const accent = theme.colors[theme.primaryColor][theme.fn.primaryShade()];

  return {
    container: {
      width: '100%',
      height: position === 'middle' ? '100%' : '20%',
      bottom: 0,
      position: 'absolute',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px',
    },
    // A true circle now, matching the skill check widget's silhouette —
    // no more rounded-rectangle card wrapping a circular ring.
    circleBadge: {
      position: 'relative',
      width: 150,
      height: 150,
      borderRadius: '50%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      fontFamily: 'Roboto',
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
      border: `2px solid ${accent}`,
      boxShadow: glass.isDarkMode ? `
        0 12px 40px rgba(0, 0, 0, 0.7),
        0 6px 20px rgba(0, 0, 0, 0.6),
        0 0 30px ${hexToRgba(accent, 0.4)},
        inset 0 1px 0 rgba(255, 255, 255, 0.1),
        inset 0 -1px 0 rgba(0, 0, 0, 0.4)
      ` : `
        0 12px 40px rgba(0, 0, 0, 0.5),
        0 6px 20px rgba(0, 0, 0, 0.4),
        0 0 30px ${hexToRgba(accent, 0.4)},
        inset 0 1px 0 rgba(255, 255, 255, 0.4),
        inset 0 -1px 0 rgba(0, 0, 0, 0.2)
      `,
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
    circleBadgeEntering: {
      animation: `${slideInScale} 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, ${breathe} 3s ease-in-out infinite 0.7s`,
    },
    circleBadgeExiting: {
      animation: `${slideOutScale} 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards`,
    },
    progressRing: {
      position: 'relative',
      width: 90,
      height: 90,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    value: {
      fontSize: '18px', // Scaled proportionally for the 90x90 canvas layout
      fontWeight: 700,
      fontFamily: 'Roboto Mono',
      color: '#ffffff',
      textShadow: '0 2px 4px rgba(0, 0, 0, 0.8)',
      letterSpacing: '1px',
    },
    // The label now lives outside the circle as its own small glass pill,
    // rather than being crammed inside the badge alongside the ring.
    labelPill: {
      marginTop: 4,
      padding: '6px 16px',
      borderRadius: 999,
      fontSize: '13px',
      fontWeight: 600,
      fontFamily: 'Roboto',
      color: 'rgba(255, 255, 255, 0.92)',
      textAlign: 'center',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.6)',
      letterSpacing: '0.5px',
      textTransform: 'uppercase',
      maxWidth: '220px',
      lineHeight: 1.4,
      background: glass.isDarkMode ? 'rgba(0, 0, 0, 0.45)' : 'rgba(255, 255, 255, 0.18)',
      border: `1px solid ${glass.isDarkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.28)'}`,
      boxShadow: '0 4px 14px rgba(0, 0, 0, 0.35)',
    },
  };
});

const CircleProgressbar: React.FC = () => {
  const [visible, setVisible] = React.useState(false);
  const [progressDuration, setProgressDuration] = React.useState(0);
  const [position, setPosition] = React.useState<'middle' | 'bottom'>('middle');
  const [label, setLabel] = React.useState('');
  const theme = useSafeTheme();
  const glass = useGlassStyle();
  const { classes, cx } = useStyles({ position, duration: progressDuration, glass });

  const progress = useMotionValue(0);
  const percentage = useTransform(progress, [0, 1], [0, 100]);
  const [currentPercentage, setCurrentPercentage] = React.useState(0);

  // Cleanups for potential race conditions
  const cancelRef = React.useRef<boolean>(false);
  const animationRef = React.useRef<any>(null);

  // Dynamic exact math circumference for 38px radius (2 * PI * 38 ≈ 238.76)
  const strokeCircumference = 2 * Math.PI * 38;

  useMotionValueEvent(percentage, "change", (latest) => {
    setCurrentPercentage(Math.round(latest));
  });

  useNuiEvent('progressCancel', () => {
    cancelRef.current = true;
    if (animationRef.current) {
      animationRef.current.stop();
    }
    progress.set(1);
    setVisible(false);
  });

  useNuiEvent<CircleProgressbarProps>('circleProgress', (data) => {
    if (visible && !cancelRef.current) return;

    cancelRef.current = false;
    if (animationRef.current) {
      animationRef.current.stop();
    }

    setVisible(true);
    setLabel(data.label || '');
    setProgressDuration(data.duration);
    setPosition(data.position || 'middle');

    progress.set(0);
    setCurrentPercentage(0);

    animationRef.current = animate(progress, 1, {
      duration: data.duration / 1000, // Convert to seconds
      ease: "linear",
      onComplete: () => {
        if (!cancelRef.current) {
          setVisible(false);
        }
      }
    });
  });

  return (
    <>
      <Stack spacing={0} className={classes.container}>
        <ScaleFade visible={visible} onExitComplete={() => fetchNui('progressComplete')}>
          <Stack spacing={10} align="center">
            <Box className={cx(classes.circleBadge)}>
              {/* Custom SVG Progress Ring */}
              <div className={classes.progressRing}>
                {/* Particle System */}
                <CircularParticleSystem />

                {/* Progress Ring SVG */}
                <motion.svg
                  width={90}
                  height={90}
                  style={{ position: 'absolute', transform: 'rotate(-90deg)' }}
                >
                  {/* Nepal Flag Vector Definition Restored */}
                  <defs>
                    <linearGradient id="nepalFlagGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#DC143C" />
                      <stop offset="100%" stopColor="#003893" />
                    </linearGradient>
                  </defs>

                  {/* Background Circle */}
                  <circle
                    cx={45}
                    cy={45}
                    r={38}
                    fill="transparent"
                    stroke="rgba(255, 255, 255, 0.1)"
                    strokeWidth={6}
                  />

                  {/* Glow Effect Layers */}
                  <motion.circle
                    cx={45}
                    cy={45}
                    r={38}
                    fill="transparent"
                    stroke="url(#nepalFlagGradient)"
                    strokeWidth={12}
                    strokeLinecap="round"
                    style={{
                      opacity: 0.15,
                      filter: 'blur(6px)',
                      pathLength: progress,
                    }}
                    strokeDasharray={`${strokeCircumference}`}
                  />
                  <motion.circle
                    cx={45}
                    cy={45}
                    r={38}
                    fill="transparent"
                    stroke="url(#nepalFlagGradient)"
                    strokeWidth={8}
                    strokeLinecap="round"
                    style={{
                      opacity: 0.25,
                      filter: 'blur(3px)',
                      pathLength: progress,
                    }}
                    strokeDasharray={`${strokeCircumference}`}
                  />

                  {/* Animated Progress Circle */}
                  <motion.circle
                    cx={45}
                    cy={45}
                    r={38}
                    fill="transparent"
                    stroke="url(#nepalFlagGradient)"
                    strokeWidth={6}
                    strokeLinecap="round"
                    style={{
                      pathLength: progress,
                    }}
                    strokeDasharray={`${strokeCircumference}`}
                  />
                </motion.svg>

                {/* Animated Percentage Text with Fade/Unblur Effect */}
                <motion.div
                  style={{
                    position: 'absolute',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    height: '100%',
                    opacity: useTransform(percentage, [0, 30], [0, 1]),
                    filter: useTransform(percentage, [0, 50], ['blur(10px)', 'blur(0px)']),
                  }}
                >
                  <Text className={classes.value}>
                    {currentPercentage}%
                  </Text>
                </motion.div>
              </div>
            </Box>

            {/* Label now floats below the circular badge as its own pill */}
            {label && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
              >
                <Text className={classes.labelPill}>{label}</Text>
              </motion.div>
            )}
          </Stack>
        </ScaleFade>
      </Stack>
    </>
  );
};

export default CircleProgressbar;
