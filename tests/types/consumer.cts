import { qrono } from 'qrono'
const t = qrono('2021-09-30')
const s: string = t.plus({ day: undefined }).toString()
console.log(s)
