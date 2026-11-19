import { Fragment } from 'react';
import { CONDITION_ATTRIBUTE_LABELS, type RuleCondition } from '../../services/rule.types';
import { conditionNumberText, type CatalogName } from '../../utils/rule-format';

/**
 * Điều kiện của quy tắc dạng chữ đọc được ("Hạng sao 4★ tiêu chuẩn, 5★ quốc tế; Mùa Tết 2027").
 * Chữ thường, không gạch chân: không phải link, không thêm điểm dừng Tab trên mỗi dòng bảng.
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
                  {name(c.attribute, id)}
                </Fragment>
              ))}
            </>
          )}
        </Fragment>
      ))}
    </>
  );
}
