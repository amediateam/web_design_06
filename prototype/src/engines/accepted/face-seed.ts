// V3 PASS_SAMPLED: face.js:4720; UTF-8, not UTF-16 or code-point hashing.
export function faceSeed(text: string): bigint {
 let hash=14695981039346656037n;
 for(const byte of new TextEncoder().encode(text)) hash=BigInt.asUintN(64,(hash^BigInt(byte))*1099511628211n);
 return hash;
}
