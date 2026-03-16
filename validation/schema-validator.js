/**
 * Schema & Registry Validator
 * Page Spec의 JSON 구조와 컴포넌트 유효성을 검증한다.
 */

export function validateSchema(layout) {
  const errors = [];

  if (!layout.pageType || typeof layout.pageType !== 'string') {
    errors.push('pageType이 없거나 문자열이 아닙니다.');
  }

  if (!Array.isArray(layout.sections) || layout.sections.length === 0) {
    errors.push('sections가 없거나 빈 배열입니다.');
  }

  if (layout.sections) {
    layout.sections.forEach((section, i) => {
      if (section.component) {
        // 단일 컴포넌트 섹션
        if (typeof section.component !== 'string') {
          errors.push(`sections[${i}].component가 문자열이 아닙니다.`);
        }
      } else if (section.layout) {
        // 그리드 레이아웃 섹션
        if (section.layout !== 'grid') {
          errors.push(`sections[${i}].layout은 "grid"만 지원합니다. 현재: "${section.layout}"`);
        }
        if (typeof section.columns !== 'number') {
          errors.push(`sections[${i}].columns가 없거나 숫자가 아닙니다.`);
        }
        if (!Array.isArray(section.children) || section.children.length === 0) {
          errors.push(`sections[${i}].children이 없거나 빈 배열입니다.`);
        }
        if (section.children) {
          section.children.forEach((child, j) => {
            if (!child.component || typeof child.component !== 'string') {
              errors.push(`sections[${i}].children[${j}].component가 없거나 문자열이 아닙니다.`);
            }
            if (child.span !== undefined && typeof child.span !== 'number' && typeof child.span !== 'object') {
              errors.push(`sections[${i}].children[${j}].span은 숫자 또는 breakpoint 객체여야 합니다.`);
            }
          });
        }
      } else {
        errors.push(`sections[${i}]에 component 또는 layout이 없습니다.`);
      }
    });
  }

  return errors;
}

export function validateRegistry(layout, registry) {
  const errors = [];
  const validComponents = Object.keys(registry.components);

  function checkComponent(componentName, variant, path) {
    if (!validComponents.includes(componentName)) {
      errors.push(`${path}: "${componentName}"은(는) 등록되지 않은 컴포넌트입니다. 사용 가능: [${validComponents.join(', ')}]`);
      return;
    }

    if (variant) {
      const validVariants = registry.components[componentName].variants;
      if (!validVariants.includes(variant)) {
        errors.push(`${path}: "${componentName}"의 variant "${variant}"은(는) 유효하지 않습니다. 사용 가능: [${validVariants.join(', ')}]`);
      }
    }
  }

  if (layout.sections) {
    layout.sections.forEach((section, i) => {
      if (section.component) {
        checkComponent(section.component, section.variant, `sections[${i}]`);
      }
      if (section.children) {
        section.children.forEach((child, j) => {
          checkComponent(child.component, child.variant, `sections[${i}].children[${j}]`);
        });
      }
    });
  }

  return errors;
}
