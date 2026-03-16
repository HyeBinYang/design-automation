/**
 * Figma Renderer
 * Page Spec을 Figma Plugin에서 import 가능한 구조로 변환한다.
 *
 * 생성 순서:
 * 1. Breakpoint별 Frame 생성
 * 2. Section Frame 생성
 * 3. Component Instance 배치 (breakpoint span 반영)
 * 4. Auto Layout 적용
 * 5. Text 채우기
 */

export function renderToFigma(pageSpec, designSystem, registry) {
  const { grid, spacing, colors, breakpoints, typography, radius, shadow } = designSystem;

  const targetBreakpoints = pageSpec.responsive?.breakpoints;

  // 반응형이 없으면 기존대로 단일 프레임 반환
  if (!targetBreakpoints || targetBreakpoints.length <= 1) {
    const bpKey = targetBreakpoints?.[0] ?? "desktop";
    const bpDef = breakpoints?.[bpKey] ?? { columns: grid.columns, frameWidth: 1440 };
    return buildFrame(pageSpec, designSystem, registry, bpKey, bpDef);
  }

  // 반응형: breakpoint별 프레임 배열 반환
  return {
    type: "PAGE",
    name: `Page: ${pageSpec.pageType}`,
    designSystem: { colors, spacing, typography, radius, shadow, grid },
    frames: targetBreakpoints.map((bp) => {
      const bpDef = breakpoints[bp];
      return buildFrame(pageSpec, designSystem, registry, bp, bpDef);
    }),
  };
}

function buildFrame(pageSpec, designSystem, registry, breakpoint, bpDef) {
  const { grid, spacing, colors } = designSystem;
  const frameWidth = bpDef.frameWidth;
  const bpColumns = bpDef.columns;

  const frame = {
    type: "FRAME",
    name: `${pageSpec.pageType} – ${breakpoint} (${frameWidth}px)`,
    breakpoint,
    layoutMode: "VERTICAL",
    primaryAxisSizingMode: "AUTO",
    counterAxisSizingMode: "FIXED",
    width: frameWidth,
    paddingLeft: grid.margin,
    paddingRight: grid.margin,
    paddingTop: spacing[6],
    paddingBottom: spacing[6],
    itemSpacing: spacing[6],
    fills: [{ type: "SOLID", color: hexToRgb(colors.bg.muted) }],
    children: [],
  };

  for (const section of pageSpec.sections) {
    if (section.component) {
      // 단일 컴포넌트 (예: header)
      const node = buildComponentNode(section, designSystem, registry);
      frame.children.push(node);
    } else if (section.layout === "grid") {
      // 그리드 섹션
      const totalSpan = section.children.reduce((sum, child) => {
        const rawSpan = child.span;
        const val = typeof rawSpan === "object" ? (rawSpan[breakpoint] ?? 1) : (rawSpan ?? 1);
        return sum + val;
      }, 0);

      const sectionFrame = {
        type: "FRAME",
        name: `Section: grid-${bpColumns}col`,
        layoutMode: "HORIZONTAL",
        layoutWrap: totalSpan > bpColumns ? "WRAP" : "NO_WRAP",
        primaryAxisSizingMode: "FIXED",
        counterAxisSizingMode: "AUTO",
        layoutAlign: "STRETCH",
        itemSpacing: section.gap || grid.gutter,
        children: [],
      };

      const totalGutter = (section.children.length - 1) * (section.gap || grid.gutter);
      const availableWidth = frameWidth - grid.margin * 2 - totalGutter;
      const columnUnit = availableWidth / bpColumns;

      for (const child of section.children) {
        const rawSpan = child.span;
        const span =
          typeof rawSpan === "object"
            ? (rawSpan[breakpoint] ?? Math.floor(bpColumns / section.children.length))
            : (rawSpan ?? Math.floor(bpColumns / section.children.length));

        const childWidth = Math.round(columnUnit * span);

        const node = buildComponentNode(child, designSystem, registry);
        node.width = childWidth;
        node.layoutAlign = "STRETCH";
        sectionFrame.children.push(node);
      }

      frame.children.push(sectionFrame);
    }
  }

  return frame;
}

function buildComponentNode(item, designSystem, registry) {
  const compDef = registry.components[item.component];
  const { colors, radius: rad, shadow: shd, spacing } = designSystem;

  const node = {
    type: "INSTANCE",
    componentKey: compDef ? compDef.figmaComponentKey : item.component,
    name: item.component,
    variant: item.variant || "default",
    props: item.props || {},
    // Auto Layout 기본 설정
    layoutMode: "VERTICAL",
    primaryAxisSizingMode: "AUTO",
    counterAxisSizingMode: "FIXED",
    paddingLeft: spacing[4],
    paddingRight: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[4],
    itemSpacing: spacing[2],
    cornerRadius: rad.md,
    fills: [{ type: "SOLID", color: hexToRgb(colors.bg.surface) }],
    effects: [{ type: "DROP_SHADOW", value: shd.sm }],
  };

  // 컴포넌트별 스타일 커스터마이징
  switch (item.component) {
    case "header":
      node.fills = [{ type: "SOLID", color: hexToRgb(colors.bg.surface) }];
      node.effects = [];
      node.cornerRadius = 0;
      node.paddingTop = spacing[6];
      node.paddingBottom = spacing[6];
      break;
    case "statCard":
      if (item.variant === "positive") {
        node.effects.push({
          type: "BORDER",
          color: hexToRgb(colors.status.positive),
          width: 2,
        });
      } else if (item.variant === "negative") {
        node.effects.push({
          type: "BORDER",
          color: hexToRgb(colors.status.negative),
          width: 2,
        });
      }
      break;
    case "chartCard":
      node.cornerRadius = rad.lg;
      node.effects = [{ type: "DROP_SHADOW", value: shd.md }];
      break;
    case "dataTable":
      node.cornerRadius = rad.lg;
      break;
  }

  return node;
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  };
}
