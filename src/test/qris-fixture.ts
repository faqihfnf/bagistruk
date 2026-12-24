import { formatCrc, serializeTlv } from "@/lib/qris";

/** Synthetic static QRIS (not a real merchant) with a freshly computed CRC. */
export function sampleStaticQris(): string {
  const body = serializeTlv([
    { tag: "00", value: "01" },
    { tag: "01", value: "11" },
    {
      tag: "26",
      value: serializeTlv([
        { tag: "00", value: "ID.CO.EXAMPLE.WWW" },
        { tag: "01", value: "936000000000000001" },
      ]),
    },
    {
      tag: "51",
      value: serializeTlv([
        { tag: "00", value: "ID.CO.QRIS.WWW" },
        { tag: "02", value: "ID1020000000001" },
      ]),
    },
    { tag: "52", value: "5812" },
    { tag: "53", value: "360" },
    { tag: "58", value: "ID" },
    { tag: "59", value: "WARUNG CONTOH" },
    { tag: "60", value: "JAKARTA" },
  ]);
  return `${body}6304${formatCrc(`${body}6304`)}`;
}
