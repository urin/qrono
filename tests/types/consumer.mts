import { qrono } from 'qrono'
const t = qrono('2021-09-30')
const n: number = t.plus(1).valueOf()
const dow: 1 | 2 | 3 | 4 | 5 | 6 | 7 = t.dayOfWeek()
console.log(n, dow)
