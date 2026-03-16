/**
 * Prompt Builder
 * 디자인 시스템 + 컴포넌트 레지스트리 + 요청을 결합하여 AI 프롬프트를 생성한다.
 */

export function buildPrompt(designSystem, registry, request, errors = []) {
  const componentList = Object.entries(registry.components)
    .map(([name, comp]) => {
      const variants = comp.variants.join(', ');
      const props = Object.entries(comp.props)
        .map(([k, v]) => `${k}(${v.type}${v.required ? ', required' : ''})`)
        .join(', ');
      return `- ${name}: variants=[${variants}], props=[${props}], minWidth=${comp.size.minWidth}col`;
    })
    .join('\n');

  const spacingTokens = Object.entries(designSystem.spacing)
    .map(([k, v]) => `${k}: ${v}px`)
    .join(', ');

  const targetBreakpoints = request.responsive?.breakpoints ?? ['desktop'];
  const breakpointList = targetBreakpoints
    .map((bp) => {
      const def = designSystem.breakpoints[bp];
      return `- ${bp}: minWidth=${def.minWidth}px, columns=${def.columns}, frameWidth=${def.frameWidth}px`;
    })
    .join('\n');

  const spanExample = targetBreakpoints.reduce((acc, bp) => {
    const cols = designSystem.breakpoints[bp].columns;
    acc[bp] = Math.floor(cols / 2);
    return acc;
  }, {});

  const isResponsive = targetBreakpoints.length > 1;

  const prompt = `You are a UI layout generator. You output ONLY valid JSON — no markdown, no explanation.

## Design System Constraints
- Grid: ${designSystem.grid.columns} columns, gutter ${designSystem.grid.gutter}px
- Spacing tokens: ${spacingTokens}
- Only use spacing values from the tokens above.

## Available Components
${componentList}

## Responsive Breakpoints
${breakpointList}

## Rules
1. Each section uses "layout": "grid" with a "columns" value matching the desktop column count (max ${designSystem.grid.columns}).
2. ${isResponsive
    ? `Children "span" must be an object with a value per breakpoint: ${JSON.stringify(spanExample)}. Each breakpoint's span values must sum to <= that breakpoint's column count.`
    : 'Children "span" values within a section must sum to <= the section\'s "columns" value.'}
3. Only use components listed above. Use exact component names.
4. Every component must include a "variant" from its allowed variants.
5. Every component must include required "props" with realistic sample data.
6. The first section should always be a "header" component.
${isResponsive ? '7. On mobile (4 columns), all children should stack to full width (span.mobile = 4).' : ''}

## Page Request
- Page type: ${request.pageType}
- Description: ${request.description}
- Target breakpoints: ${targetBreakpoints.join(', ')}
${errors.length > 0 ? `
## Errors from Previous Attempt — Fix These
${errors.map((e) => `- ${e}`).join('\n')}
` : ''}

## Output Format
Return ONLY a JSON object with this exact structure:
{
  "pageType": "${request.pageType}",
  "responsive": ${JSON.stringify({ breakpoints: targetBreakpoints })},
  "sections": [
    {
      "component": "header",
      "variant": "default",
      "props": { "title": "..." }
    },
    {
      "layout": "grid",
      "columns": ${designSystem.grid.columns},
      "gap": <spacing_token_value>,
      "children": [
        {
          "component": "<name>",
          "variant": "<variant>",
          "span": ${isResponsive ? JSON.stringify(spanExample) : '<number>'},
          "props": { ... }
        }
      ]
    }
  ]
}

Generate the layout now.`;

  return prompt;
}
