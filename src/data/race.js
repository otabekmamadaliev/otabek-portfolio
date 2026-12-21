// Two real runs, recorded on 21 December 2026 from POST /api/lab/benchmark on the live
// Cure Medical deployment: 24 requests for one 10:00 appointment, sent at once.
// Times are milliseconds from the start of the run. The page plays them back slowly.
//
// read: when this request saw whether the time was free (only the naive version reads first)
// end:  when the server answered
// kind: win = booked, dup = also "booked" (a double booking), no = refused

const naive = [
  [46, 123, 'dup'], [46, 131, 'dup'], [70, 153, 'dup'], [119, 162, 'no'], [72, 165, 'dup'], [153, 184, 'no'],
  [46, 124, 'dup'], [124, 161, 'no'], [71, 146, 'dup'], [88, 175, 'dup'], [46, 119, 'win'], [146, 178, 'no'],
  [124, 158, 'no'], [124, 145, 'no'], [153, 179, 'no'], [152, 179, 'no'], [124, 149, 'no'], [153, 183, 'no'],
  [91, 174, 'dup'], [131, 172, 'no'], [93, 159, 'dup'], [90, 152, 'dup'], [97, 210, 'dup'], [153, 176, 'no'],
]

export const RACE = {
  naive: naive.map(([read, end, kind]) => ({ read, end, kind })),
  // Every answer of the single-statement version came back in the same 66 ms batch.
  atomic: Array.from({ length: 24 }, (_, i) => ({ read: 66, end: 66, kind: i === 12 ? 'win' : 'no' })),
}
