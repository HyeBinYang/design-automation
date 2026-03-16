/**
 * Layout & Token Validator
 * 12-column 그리드 제약과 spacing token 사용 여부를 검증한다.
 */

export function validateLayout(layout, designSystem) {
  const errors = [];
  const maxColumns = designSystem.grid.columns; // 12
  const breakpoints = designSystem.breakpoints ?? {};
  const isResponsive = layout.responsive?.breakpoints?.length > 1;

  if (layout.sections) {
    layout.sections.forEach((section, i) => {
      if (section.layout === 'grid') {
        // columns 값 검증
        if (section.columns > maxColumns) {
          errors.push(
            `sections[${i}]: columns=${section.columns}은(는) 최대 ${maxColumns}을(를) 초과합니다.`
          );
        }

        if (section.children) {
          if (isResponsive) {
            // breakpoint별 개별 span 검증 (wrapping 허용 — 개별 span이 해당 bp 컬럼 수를 초과하면 안 됨)
            for (const bp of layout.responsive.breakpoints) {
              const bpColumns = breakpoints[bp]?.columns ?? maxColumns;
              section.children.forEach((child, j) => {
                const rawSpan = child.span;
                const val = typeof rawSpan === 'object' ? (rawSpan[bp] ?? 1) : (rawSpan ?? 1);
                if (val > bpColumns) {
                  errors.push(
                    `sections[${i}].children[${j}] [${bp}]: span(${val})이 ${bp} columns(${bpColumns})을(를) 초과합니다.`
                  );
                }
              });
            }
          } else {
            // 단일 span 합 검증
            const totalSpan = section.children.reduce((sum, child) => {
              return sum + (child.span || 1);
            }, 0);

            if (totalSpan > (section.columns || maxColumns)) {
              errors.push(
                `sections[${i}]: children의 span 합(${totalSpan})이 columns(${section.columns || maxColumns})을(를) 초과합니다.`
              );
            }
          }
        }
      }
    });
  }

  return errors;
}

export function validateTokens(layout, designSystem) {
  const errors = [];
  const validSpacing = Object.values(designSystem.spacing);

  if (layout.sections) {
    layout.sections.forEach((section, i) => {
      if (section.gap !== undefined) {
        if (!validSpacing.includes(section.gap)) {
          errors.push(
            `sections[${i}]: gap=${section.gap}은(는) 유효한 spacing token이 아닙니다. 사용 가능: [${validSpacing.join(', ')}]`
          );
        }
      }
    });
  }

  return errors;
}
