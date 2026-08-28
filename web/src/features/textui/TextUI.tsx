import React from 'react';
import { useNuiEvent } from '../../hooks/useNuiEvent';
import { Box, createStyles, Group, keyframes } from '@mantine/core';
import ReactMarkdown from 'react-markdown';
import ScaleFade from '../../transitions/ScaleFade';
import remarkGfm from 'remark-gfm';
import type { TextUiPosition, TextUiProps } from '../../typings';
import MarkdownComponents from '../../config/MarkdownComponents';
import LibIcon from '../../components/LibIcon';
import { useGlassStyle } from '../../hooks/useGlassStyle';

const breathe = keyframes({
  '0%, 100%': {
    transform: 'scale(1)',
    opacity: 1,
  },
  '50%': {
    transform: 'scale(1.005)',
    opacity: 0.97,
  },
});

const slideInScale = keyframes({
  '0%': {
    transform: 'translateY(-16px) scale(0.92)',
    opacity: 0,
  },
  '60%': {
    transform: 'translateY(3px) scale(1.02)',
    opacity: 0.95,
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
    transform: 'translateY(-14px) scale(0.92)',
    opacity: 0,
  },
});

const horizontalPulse = keyframes({
  '0%': {
    transform: 'translateX(-100%)',
  },
  '100%': {
    transform: 'translateX(200%)',
  },
});

const useStyles = createStyles((theme, params: { position?: TextUiPosition }) => {
  const glass = useGlassStyle();
  const glassDark = theme.other?.glassDark;
  // Red→blue, matching the accent treatment used across the rest of the UI
  // (context menu / list menu headers, dialogs) — flag photo background is
  // untouched, only this thin accent line picks up the second color.
  const accent =
    theme.other?.flag?.gradientSoft ??
    `linear-gradient(90deg, transparent, ${theme.colors?.[theme.primaryColor]?.[theme.fn?.primaryShade() ?? 5] ?? '#DC143C'}, transparent)`;

  return {
    wrapper: {
      height: '100%',
      width: '100%',
      position: 'absolute',
      display: 'flex',
      alignItems:
        params.position === 'top-center' ? 'flex-start' :
        params.position === 'bottom-center' ? 'flex-end' : 'center',
      justifyContent:
        params.position === 'right-center' ? 'flex-end' :
        params.position === 'left-center' ? 'flex-start' : 'center',
      padding: '20px',
      pointerEvents: 'none',
    },
    container: {
      position: 'relative',
      overflow: 'hidden',
      fontFamily: theme.fontFamily,

      // Flag as the container's own background at full strength, with the
      // theme's glassDark gradient layered on top at partial opacity (see
      // '&::before' below) instead of blended at full strength — this keeps
      // the flag clearly visible while still tinting/dimming enough for
      // text legibility.
      backgroundImage: `url('https://i.ibb.co/jv5crPTQ/flagnepal.png')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',

      border: `1px solid ${glassDark?.border ?? 'rgba(90, 130, 200, 0.35)'}`,
      boxShadow: glassDark?.shadow ?? `
        0 10px 30px rgba(0, 0, 0, 0.4),
        0 2px 8px rgba(0, 0, 0, 0.25),
        inset 0 1px 0 rgba(255, 255, 255, 0.07)
      `,

      borderRadius: glassDark?.borderRadius ?? '14px',
      padding: '14px 18px',
      minWidth: '200px',
      maxWidth: '400px',
      animation: `${breathe} 4s ease-in-out infinite`,

      // subtle top accent line instead of a heavy full border
      '&::after': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '2px',
        background: accent,
        opacity: 0.8,
      },

      // Theme tint sits above the flag but below the text — its opacity is
      // what controls how strongly the flag shows through. Lower = more flag.
      '&::before': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: `
          ${glassDark?.textureOverlay ?? 'radial-gradient(circle at 25% 15%, rgba(255, 255, 255, 0.06) 0%, transparent 55%)'},
          ${glassDark?.background ?? 'linear-gradient(155deg, #2a2e38 0%, #1c1f26 55%, #121419 100%)'}
        `,
        opacity: 0.55,
        borderRadius: 'inherit',
        zIndex: -1,
        pointerEvents: 'none',
      },
    },
    containerEntering: {
      animation: `${slideInScale} 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards, ${breathe} 4s ease-in-out infinite 0.45s`,
    },
    containerExiting: {
      animation: `${slideOutScale} 0.3s cubic-bezier(0.4, 0, 1, 1) forwards`,
    },
    contentWrapper: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      position: 'relative',
      zIndex: 2,
    },
    iconContainer: {
      position: 'relative',
      flexShrink: 0,
      display: 'flex',
      alignItems: 'center',
    },
    iconGlow: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      borderRadius: '50%',
      opacity: 0.18,
      filter: 'blur(10px)',
      zIndex: -1,
      animation: `${breathe} 3s ease-in-out infinite`,
    },
    textContent: {
      flex: 1,
      minWidth: 0,
      fontSize: '15px',
      color: theme.colors?.gray?.[1] ?? 'rgba(255, 255, 255, 0.95)',
      fontFamily: theme.fontFamily,
      lineHeight: 1.45,
      letterSpacing: '-0.01em',
      fontWeight: 450,
      textShadow: '0 1px 3px rgba(0, 0, 0, 0.5)',

      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
      textAlign: 'left',

      paddingRight: '4px',
      position: 'relative',
      zIndex: 10,
      whiteSpace: 'pre-line',

      '& p': {
        width: '100%',
        textAlign: 'left',
        margin: '0 0 4px 0',
        whiteSpace: 'pre-line',
        '&:last-child': {
          marginBottom: 0,
        },
      },
      '& strong': {
        fontWeight: 650,
        color: theme.white ?? '#ffffff',
        textShadow: '0 1px 4px rgba(0, 0, 0, 0.6)',
      },
      '& em': {
        fontStyle: 'italic',
        opacity: 0.9,
      },
      '& code': {
        background: 'rgba(255, 255, 255, 0.12)',
        padding: '2px 6px',
        borderRadius: '5px',
        fontSize: '13.5px',
        fontFamily: theme.fontFamilyMonospace ?? "'Roboto Mono', Consolas, monospace",
      },
    },
    textContentNoIcon: {
      width: '100%',
      textAlign: 'center',
      paddingRight: '0px',
    },
    positionTop: {
      marginTop: '40px',
    },
    positionBottom: {
      marginBottom: '40px',
    },
    positionLeft: {
      marginLeft: '40px',
    },
    positionRight: {
      marginRight: '40px',
    },
    horizontalPulse: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      width: '40%',
      height: '2px',
      background: accent,
      opacity: 0.7,
      animation: `${horizontalPulse} 3.5s linear infinite`,
      zIndex: 10,
    },
  };
});

const TextUI: React.FC = () => {
  const [data, setData] = React.useState<TextUiProps>({
    text: '',
    position: 'right-center',
  });
  const [visible, setVisible] = React.useState(false);
  const { classes, cx } = useStyles({ position: data.position });

  useNuiEvent<TextUiProps>('textUi', (data) => {
    if (!data.position) data.position = 'right-center'; // Default right position
    setData(data);
    setVisible(true);
  });

  useNuiEvent('textUiHide', () => setVisible(false));

  // Get position-specific styling
  const getPositionStyles = () => {
    const styles: React.CSSProperties = {};

    switch (data.position) {
      case 'top-center':
        styles.marginTop = '40px';
        break;
      case 'bottom-center':
        styles.marginBottom = '40px';
        break;
      case 'left-center':
        styles.marginLeft = '40px';
        break;
      case 'right-center':
        styles.marginRight = '40px';
        break;
    }

    return styles;
  };

  return (
    <>
      <Box className={classes.wrapper}>
        <ScaleFade visible={visible}>
          <Box
            style={{
              ...data.style,
              ...getPositionStyles(),
            }}
            className={cx(classes.container)}
          >
            <div className={classes.contentWrapper}>
              {data.icon && (
                <div className={classes.iconContainer}>
                  {/* Icon glow effect */}
                  <div
                    className={classes.iconGlow}
                    style={{
                      background: data.iconColor || '#ffffff',
                    }}
                  />
                  <LibIcon
                    icon={data.icon}
                    fixedWidth
                    size="lg"
                    animation={data.iconAnimation}
                    style={{
                      color: data.iconColor || '#ffffff',
                      filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.35))',
                      fontSize: '19px',
                      alignSelf: !data.alignIcon || data.alignIcon === 'center' ? 'center' : 'flex-start',
                    }}
                  />
                </div>
              )}
              <div className={cx(classes.textContent, !data.icon && classes.textContentNoIcon)}>
                <ReactMarkdown components={MarkdownComponents} remarkPlugins={[remarkGfm]}>
                  {data.text}
                </ReactMarkdown>
              </div>
            </div>

            {/* Subtle progress-style pulse line at bottom */}
            <div className={classes.horizontalPulse} />
          </Box>
        </ScaleFade>
      </Box>
    </>
  );
};

export default TextUI;
