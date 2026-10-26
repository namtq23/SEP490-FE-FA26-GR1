import { Fragment } from 'react';
import { CONDITION_ATTRIBUTE_LABELS, type RuleCondition } from '../../services/rule.types';
import { conditionNumberText, type CatalogName } from '../../utils/rule-format';

/** Thuộc tính mà giá trị là id danh mục — hiện tên, rê chuột thấy id. */
const CATALOG = new Set(['star_tier', 'segment', 'season', 'region', 'event']);

/**
 * Điều kiện của quy tắc dạng chữ đọc được ("Hạng sao 4★ tiêu chuẩn, 5★ quốc tế; Mùa Tết 2027").
 * Tên danh mục gạch chấm, rê chuột (hoặc focus bằng bàn phím) hiện id thật để đối chiếu.
 */
export function ConditionsText({ conditions, name }: { conditions: RuleCondition[]; name: CatalogName }) {
  if (conditions.length === 0) return <>Mọi điều kiện</>;
  return (
    <>
      {conditions.map((c, i) => (
        <Fragment key={`${c.attribute}-${i}`}>
          {i > 0 && '; '}
          {c.operator !== 'in' ? (
            `${CONDITION_ATTRIBUTE_LABELS[c.attribute]} ${conditionNumberText(c)}`
          ) : (
            <>
              {c.attribute === 'weekday' ? 'đêm ' : `${CONDITION_ATTRIBUTE_LABELS[c.attribute]} `}
              {(c.values ?? []).map((id, j) => (
                <Fragment key={id}>
                  {j > 0 && ', '}
                  {CATALOG.has(c.attribute) ? (
                    <span
                      title={`Mã: ${id}`}
                      tabIndex={0}
                      className="cursor-help underline decoration-dotted underline-offset-2"
                    >
                      {name(c.attribute, id)}
                    </span>
                  ) : (
                    name(c.attribute, id)
                  )}
                </Fragment>
              ))}
            </>
          )}
        </Fragment>
      ))}
    </>
  );
}
