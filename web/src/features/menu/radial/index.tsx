import React, { useEffect, useMemo, useState } from 'react';
import { Box, createStyles, Text, Stack, Group, keyframes } from '@mantine/core';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { useNuiEvent } from '../../../hooks/useNuiEvent';
import { fetchNui } from '../../../utils/fetchNui';
import { isIconUrl } from '../../../utils/isIconUrl';
import ScaleFade from '../../../transitions/ScaleFade';
import type { RadialMenuItem } from '../../../typings';
import { useLocales } from '../../../providers/LocaleProvider';
import LibIcon from '../../../components/LibIcon';
import { useGlassStyle } from '../../../hooks/useGlassStyle';

import { useSafeTheme } from '../../../hooks/useSafeTheme';

// ── Layout ────────────────────────────────────────────────────────────────────
// NoPixel-style honeycomb: pointy-top hexagon tiles in centered rows (max 4
// per row) — the category grid, the Previous/Next-page row, and the Exit row
// are all just more rows in the same nested, always-touching sequence, not
// a pie wheel.
//
// Every row sits tight against the one above it (rows overlap by 25% of a
// hex's height, which is exactly how far a hex's point recedes from its own
// bounding box — that's what makes two rows look like one continuous comb
// instead of two stacked shelves). Whether that requires an extra half-step
// horizontal nudge depends on simple hex-grid parity: a row's items sit on
// half-integer multiples of the hex step when its item count is even, and
// on whole-integer multiples when odd. Two rows land cleanly in each other's
// gaps (no shared x-position, so no collision) exactly when their item
// counts differ by an ODD number — that includes differing by 1, which is
// why unequal rows already nested for free. Counts differing by an EVEN
// number (0, 2, 4 — same-length rows included) sit on the *same* parity, so
// without a nudge every item would land in the same column as one above it;
// adding a half-step shift flips the parity and the same tight overlap
// becomes safe again. So: odd difference -> nest as-is; even difference ->
// nest plus a half-step nudge. Either way, every row now visibly touches.
const MAX_PER_ROW = 4;
const HEX_W = 100;
const HEX_H = HEX_W * (2 / Math.sqrt(3)); // regular hexagon, point at top/bottom
const ROW_OVERLAP = HEX_H * 0.25; // every row sits HEX_H * 0.75 apart center-to-center
const HEX_STEP = HEX_W + 6; // center-to-center spacing of hexes within a row (see HEX_GAP)
const HEX_GAP = 6; // small visible seam between touching hexes, like the reference
// Pointy-top hexagon: point at 50%/0% and 50%/100%, flat vertical edges on
// the left/right sides spanning the middle half of the height.
const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

type Cell =
  | { kind: 'item'; item: RadialMenuItem; index: number }
  | { kind: 'prev' }
  | { kind: 'next' }
  | { kind: 'exit'; isBack: boolean; closeLabel: string };

const splitIntoRows = (items: RadialMenuItem[]): Cell[][] => {
  if (items.length === 0) return [];

  const rowCount = Math.ceil(items.length / MAX_PER_ROW);
  const base = Math.floor(items.length / rowCount);
  const remainder = items.length % rowCount;

  const rows: Cell[][] = [];
  let cursor = 0;
  for (let r = 0; r < rowCount; r++) {
    // Earlier rows get the extra item first (e.g. 7 items -> [4, 3]),
    // matching the reference layout.
    const size = base + (r < remainder ? 1 : 0);
    rows.push(
      items.slice(cursor, cursor + size).map((item, i) => ({ kind: 'item' as const, item, index: cursor + i }))
    );
    cursor += size;
  }
  return rows;
};

type RowLayout = { cells: Cell[]; offsetPx: number; marginTop: number };

// Every row nests tight against the previous one (see the big comment
// above). Rows whose length differs from the previous row by an even number
// need an extra half-step horizontal nudge to land in a safe gap instead of
// directly on top of an existing hex; the nudge alternates direction so a
// menu with several such transitions in a row doesn't drift sideways.
//
// The last row is always the Back/Close hex, and it's pinned to dead center
// (offset 0) instead of following that cascading nudge — it's the one
// control every menu has in common, so keeping it in the same spot across
// menus with different item counts matters more than it always touching
// the row above. Its vertical spacing still adapts: tight when center is
// actually a safe (non-colliding) spot relative to the row above it, a
// plain gap when it isn't.
const buildRowLayout = (rows: Cell[][]): RowLayout[] => {
  let offsetSteps = 0;
  let evenNudges = 0;
  const layout: RowLayout[] = [];

  rows.forEach((cells, r) => {
    if (r === 0) {
      layout.push({ cells, offsetPx: 0, marginTop: 0 });
      return;
    }

    const prevLen = rows[r - 1].length;
    const isLast = r === rows.length - 1;

    if (isLast) {
      const prevOffsetSteps = layout[r - 1].offsetPx / HEX_STEP;
      const relSteps = -prevOffsetSteps; // this row's position relative to the previous row's own center
      const prevItemSteps = Array.from({ length: prevLen }, (_, i) => i - (prevLen - 1) / 2);
      const collides = prevItemSteps.some((p) => Math.abs(p - relSteps) < 0.01);
      layout.push({ cells, offsetPx: 0, marginTop: collides ? HEX_GAP : -ROW_OVERLAP });
      return;
    }

    const diff = Math.abs(cells.length - prevLen);
    if (diff % 2 === 0) {
      offsetSteps += evenNudges % 2 === 0 ? 0.5 : -0.5;
      evenNudges++;
    }
    layout.push({ cells, offsetPx: offsetSteps * HEX_STEP, marginTop: -ROW_OVERLAP });
  });

  return layout;
};

const popIn = keyframes({
  '0%': { opacity: 0, transform: 'scale(0.85)' },
  '100%': { opacity: 1, transform: 'scale(1)' },
});

const useStyles = createStyles((theme, { glass }: { glass: ReturnType<typeof useGlassStyle> }) => {
  const red = theme.colors.red[8];
  const blue = theme.colors.blue[8];
  const purple = theme.colors.violet ? theme.colors.violet[7] : '#7c3aed';

  return {
    wrapper: {
      position: 'absolute',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      background: 'transparent',
    },
    row: {
      gap: HEX_GAP,
    },
    hex: {
      position: 'relative',
      width: HEX_W,
      height: HEX_H,
      flexShrink: 0,
      clipPath: HEX_CLIP,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 5,
      padding: '0 14px',
      cursor: 'pointer',
      background: 'rgba(16, 16, 18, 0.92)',
      filter: 'drop-shadow(0 0 0 1px rgba(255, 255, 255, 0.1)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5))',
      transition: 'background 0.12s ease',
      animation: `${popIn} 0.18s ease-out backwards`,
    },
    hexIcon: {
      fontSize: 20,
      color: '#ffffff',
    },
    hexLabel: {
      fontSize: 11,
      fontWeight: 500,
      color: 'rgba(255, 255, 255, 0.92)',
      textAlign: 'center',
      lineHeight: 1.2,
      maxWidth: HEX_W - 30,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.7)',
    },
    prevHex: {
      background: `linear-gradient(160deg, ${purple} 0%, ${purple}cc 100%)`,
      '&:hover': { background: purple },
    },
    nextHex: {
      background: `linear-gradient(160deg, ${blue} 0%, ${blue}cc 100%)`,
      '&:hover': { background: blue },
    },
    exitHex: {
      background: `linear-gradient(160deg, ${red} 0%, ${red}dd 100%)`,
      filter: 'drop-shadow(0 0 0 1px rgba(255, 255, 255, 0.15)) drop-shadow(0 4px 12px rgba(220, 20, 60, 0.4))',
      '&:hover': {
        background: red,
      },
    },
  };
});

const PAGE_SIZE = 7; // Max items shown per page — always splits into a clean 4+3 grid

const RadialMenu: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [radialMenu, setRadialMenu] = useState<{ items: RadialMenuItem[]; sub?: boolean; page: number }>({
    items: [],
    sub: false,
    page: 1,
  });
  const [menuItems, setMenuItems] = useState<RadialMenuItem[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const { locale } = useLocales();
  const theme = useSafeTheme();
  const glass = useGlassStyle();

  const { classes, cx } = useStyles({ glass });

  const changePage = async (increment?: boolean) => {
    await fetchNui('radialTransition');

    setTimeout(() => {
      setVisible(true);
      setRadialMenu({ ...radialMenu, page: increment ? radialMenu.page + 1 : radialMenu.page - 1 });
    }, 100);

    setVisible(true);
    setRadialMenu({ ...radialMenu, page: increment ? radialMenu.page + 1 : radialMenu.page - 1 });
  };

  // Smart back button handler
  const handleBackButton = () => {
    if (radialMenu.page > 1) {
      // If on page 2+, go back a page first
      changePage(false);
    } else if (radialMenu.sub) {
      // If on page 1 but in submenu, go back to parent menu
      fetchNui('radialBack');
    } else {
      // Close the menu properly
      handleClose();
    }
  };

  const totalPages = Math.ceil((radialMenu.items?.length || 0) / PAGE_SIZE);
  const hasPrev = radialMenu.page > 1;
  const hasNext = radialMenu.page < totalPages;

  // Full page of items — no slot reserved for a "more" tile, pagination is
  // handled by the dedicated Previous/Next hexes appended below.
  useEffect(() => {
    if (!radialMenu.items || radialMenu.items.length <= PAGE_SIZE) {
      setMenuItems(radialMenu.items || []);
      return;
    }

    const startIndex = (radialMenu.page - 1) * PAGE_SIZE;
    setMenuItems(radialMenu.items.slice(startIndex, startIndex + PAGE_SIZE));
  }, [radialMenu.items, radialMenu.page]);

  useNuiEvent('openRadialMenu', async (data: { items: RadialMenuItem[]; sub?: boolean; option?: string } | false) => {
    if (!data) return setVisible(false);
    let initialPage = 1;
    if (data.option) {
      const optionIndex = data.items.findIndex(item => item.menu === data.option);
      if (optionIndex !== -1) {
        initialPage = Math.floor(optionIndex / PAGE_SIZE) + 1;
      }
    }
    setRadialMenu({ ...data, page: initialPage });
    setVisible(true);
  });

  useNuiEvent('refreshItems', (data: RadialMenuItem[]) => {
    setRadialMenu({ ...radialMenu, items: data });
  });

  const handleItemClick = async (index: number) => {
    const clickIndex = radialMenu.page === 1 ? index : (radialMenu.page - 1) * PAGE_SIZE + index;
    fetchNui('radialClick', clickIndex);
  };

  const handleClose = () => {
    setVisible(false);
    fetchNui('radialClose'); // Proper close event that handles focus
  };

  // ESC key handler to close radial from any page/submenu
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && visible) {
        event.preventDefault();
        handleClose(); // Close immediately, bypassing back navigation
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible]);

  const handleRightClick = async () => {
    if (radialMenu.page > 1) await changePage();
    else if (radialMenu.sub) fetchNui('radialBack');
  };

  const isBack = radialMenu.page > 1 || !!radialMenu.sub;

  // One unified sequence of rows — grid, then Previous/Next (whichever
  // apply), then Exit — all nested tight against each other (see
  // buildRowLayout).
  const rowLayout = useMemo(() => {
    const gridRows = splitIntoRows(menuItems);
    const navRow: Cell[] = [
      ...(hasPrev ? [{ kind: 'prev' as const }] : []),
      ...(hasNext ? [{ kind: 'next' as const }] : []),
    ];
    const exitRow: Cell[] = [{ kind: 'exit', isBack, closeLabel: locale.ui.close }];
    return buildRowLayout([...gridRows, ...(navRow.length ? [navRow] : []), exitRow]);
  }, [menuItems, hasPrev, hasNext, isBack, locale.ui.close]);

  return (
    <Box className={classes.wrapper} onContextMenu={handleRightClick}>
      <ScaleFade visible={visible}>
        <Stack align="center" spacing={0}>
          {rowLayout.map(({ cells: row, offsetPx, marginTop }, rowIndex) => (
            <Group
              key={`row-${rowIndex}`}
              noWrap
              className={classes.row}
              style={{
                marginTop,
                transform: offsetPx ? `translateX(${offsetPx}px)` : undefined,
              }}
            >
              {row.map((cell, cellIndex) => {
                if (cell.kind === 'item') {
                  const { item, index } = cell;
                  const accent = index % 2 === 0 ? theme.colors.red[8] : theme.colors.blue[8];
                  const isHovered = hoveredIndex === index;

                  return (
                    <Box
                      key={`hex-${index}`}
                      className={classes.hex}
                      style={{
                        background: isHovered ? accent : undefined,
                        animationDelay: `${(rowIndex * MAX_PER_ROW + cellIndex) * 0.02}s`,
                      }}
                      onMouseEnter={() => setHoveredIndex(index)}
                      onMouseLeave={() => setHoveredIndex((prev) => (prev === index ? null : prev))}
                      onClick={() => handleItemClick(index)}
                    >
                      {typeof item.icon === 'string' && isIconUrl(item.icon) ? (
                        <img
                          src={item.icon}
                          width={Math.min(Math.max(item.iconWidth || 20, 16), 32)}
                          height={Math.min(Math.max(item.iconHeight || 20, 16), 32)}
                          alt={item.label}
                          style={{ filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6))' }}
                        />
                      ) : (
                        <LibIcon icon={item.icon as IconProp} fixedWidth className={classes.hexIcon} />
                      )}
                      <Text className={classes.hexLabel}>{item.label}</Text>
                    </Box>
                  );
                }

                if (cell.kind === 'prev') {
                  return (
                    <Box key="prev" className={cx(classes.hex, classes.prevHex)} onClick={() => changePage(false)}>
                      <LibIcon icon="angles-left" className={classes.hexIcon} />
                      <Text className={classes.hexLabel}>Previous Page</Text>
                    </Box>
                  );
                }

                if (cell.kind === 'next') {
                  return (
                    <Box key="next" className={cx(classes.hex, classes.nextHex)} onClick={() => changePage(true)}>
                      <LibIcon icon="angles-right" className={classes.hexIcon} />
                      <Text className={classes.hexLabel}>Next Page</Text>
                    </Box>
                  );
                }

                return (
                  <Box key="exit" className={cx(classes.hex, classes.exitHex)} onClick={handleBackButton}>
                    <LibIcon icon={cell.isBack ? 'arrow-left' : 'xmark'} className={classes.hexIcon} />
                    <Text className={classes.hexLabel}>{cell.isBack ? 'Back' : cell.closeLabel}</Text>
                  </Box>
                );
              })}
            </Group>
          ))}
        </Stack>
      </ScaleFade>
    </Box>
  );
};

export default RadialMenu;
