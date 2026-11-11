import { useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAreas, useCheckRequirements, useCountryOptions } from '../../hooks/use-visa-exemptions';

/** Kiểm tra thử: khách quốc tịch này đi các khu vực này có cần visa không (cùng logic gợi ý khi lập báo giá). */
export function VisaRequirementsChecker() {
  const countries = useCountryOptions();
  const areas = useAreas();
  const check = useCheckRequirements();
  const [nationality, setNationality] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const result = check.data;
  const areaName = (id: string) => areas.data?.find((a) => a.id === id)?.name ?? `#${id}`;

  return (
    <section
      className="grid gap-3 rounded-xl border border-rule bg-sheet p-4 shadow-card"
      aria-label="Kiểm tra thử"
    >
      <div>
        <h2 className="text-h3 font-serif">Kiểm tra thử</h2>
        <p className="text-caption text-ink-3">
          Chọn quốc tịch khách và các khu vực của lịch trình. Cần visa nếu có ít nhất một khu vực chưa được
          miễn.
        </p>
      </div>
      <Select
        value={nationality}
        onValueChange={(v) => {
          setNationality(v);
          check.reset();
        }}
      >
        <SelectTrigger aria-label="Quốc tịch khách" className="w-full max-w-xs">
          <SelectValue placeholder="Quốc tịch khách" />
        </SelectTrigger>
        <SelectContent>
          {(countries.data ?? []).map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {(areas.data ?? []).map((a) => (
          <div key={a.id} className="flex items-center gap-2">
            <Checkbox
              id={`req-area-${a.id}`}
              checked={picked.includes(a.id)}
              onCheckedChange={(on) => {
                setPicked((cur) => (on ? [...cur, a.id] : cur.filter((id) => id !== a.id)));
                check.reset();
              }}
            />
            <Label htmlFor={`req-area-${a.id}`}>{a.name}</Label>
          </div>
        ))}
        {!areas.data?.length && <p className="text-caption text-ink-3">Chưa có khu vực nào.</p>}
      </div>
      <div>
        <Button
          variant="outline"
          disabled={!nationality || !picked.length || check.isPending}
          onClick={() => check.mutate({ nationalityCountryId: nationality, areaIds: picked })}
        >
          Kiểm tra
        </Button>
      </div>
      {result && (
        <Banner
          variant={result.visaRequired ? 'warning' : 'success'}
          title={result.visaRequired ? 'Cần visa' : 'Không cần visa'}
          detail={
            result.visaRequired
              ? `Chưa được miễn: ${result.notExemptAreaIds.map(areaName).join(', ')}.`
              : `Được miễn ở: ${result.exemptions.map((e) => `${e.administrativeAreaName} (${e.maxStayDays ? `${e.maxStayDays} ngày` : 'không giới hạn ngày'})`).join(', ')}.`
          }
        />
      )}
    </section>
  );
}
