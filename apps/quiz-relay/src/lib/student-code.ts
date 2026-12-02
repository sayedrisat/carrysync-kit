/**
 * Short code for the pseudonymous participant ID. Students see their own code and
 * teachers see the same one in the results, so no names travel through QR codes.
 */
export function studentCode(participantId: string): string {
  return participantId.slice(0, 8).toUpperCase();
}
