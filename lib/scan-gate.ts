// A held label counts once; another label can be read immediately. Identical
// labels re-arm after leaving the view, rather than on a repeating timer.
export function createScanGate(){let last='',seenAt=-Infinity,acceptedAt=-Infinity;return {accept(text:string,now:number,blocked=false){const gap=now-seenAt,same=text===last;if(same)seenAt=now;if(blocked)return false;if(same&&(gap<350||now-acceptedAt<700))return false;last=text;seenAt=now;acceptedAt=now;return true;}};}
