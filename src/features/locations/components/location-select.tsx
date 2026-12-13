"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Plus } from "@/components/ui/icons";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import type { TrainingLocation } from "../types";
import { ROUTES } from "@/lib/navigation/routes";

export function LocationSelect({
  id,
  name = "location",
  defaultValue = "",
  locations = [],
  placeholder = "Selecione o local ou dojang",
  required,
}: {
  id?: string;
  name?: string;
  defaultValue?: string;
  locations?: TrainingLocation[];
  placeholder?: string;
  required?: boolean;
}) {
  const router = useRouter();
  const knownMatch = locations.find(
    (loc) => loc.name.toLowerCase() === defaultValue.toLowerCase()
  );
  const container = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    knownMatch ? "location:" + knownMatch.id : defaultValue ? "custom" : null
  );
  const [customValue, setCustomValue] = useState(knownMatch ? "" : defaultValue);

  const handleSelectChange = (val: string | null) => {
    if (val === "__new__") {
      router.push(ROUTES.adminLocations);
      return;
    }
    setSelectedId(val);
  };

  const options = new Map(locations.map((location) => ["location:" + location.id, location]));
  const label = (key: string) => options.get(key)?.name ??
    (key === "custom" ? "Outro endereço" : "Cadastrar novo local");
  const finalValue = selectedId === "custom" ? customValue : options.get(selectedId ?? "")?.name ?? "";
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

  return (
    <div ref={container} className="space-y-2">
      <input type="hidden" name={name} value={finalValue} />

      <Combobox
        items={[...options.keys(), "custom", "__new__"]}
        value={selectedId}
        onValueChange={handleSelectChange}
        itemToStringLabel={label}
        required={required}
        filter={(key, search) => !options.has(key) ||
          normalize(label(key) + " " + (options.get(key)?.address ?? "")).includes(normalize(search.trim()))}
      >
        <ComboboxInput id={id} className="h-11 w-full" placeholder={placeholder} />
        <ComboboxContent container={container} className="min-w-0">
          <ComboboxList>
            {(key: string) => {
              const address = options.get(key)?.address;
              return (
                <ComboboxItem key={key} value={key} className="min-h-11">
                  {key === "__new__" ? <Plus aria-hidden /> : <MapPin aria-hidden />}
                  <span className="min-w-0 wrap-anywhere">
                    {label(key)}
                    {address && <span className="block text-xs text-muted-foreground">{address}</span>}
                  </span>
                </ComboboxItem>
              );
            }}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>

      {selectedId === "custom" ? (
        <div className="pt-1">
          <Input
            aria-label="Endereço ou nome do local"
            value={customValue}
            onChange={(e) => setCustomValue(e.target.value)}
            placeholder="Digite o endereço ou nome do local"
            className="h-11 text-sm"
            required={required}
            autoFocus
          />
        </div>
      ) : null}
    </div>
  );
}
