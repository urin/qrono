import { qrono } from 'qrono'
const t = qrono('2021-09-30')
const n: number = t.plus(1).valueOf()
const dow: 1 | 2 | 3 | 4 | 5 | 6 | 7 = t.dayOfWeek()
console.log(n, dow)

// Qrono counts milliseconds and QronoDate counts days, so they do not compare.
const d = qrono.date('2021-09-30')
t.isSame(new Date())
d.isSame(qrono.date('2021-09-30'))
// @ts-expect-error QronoDate is not comparable with Qrono
t.isAfter(d)
// @ts-expect-error Qrono is not comparable with QronoDate
d.isBefore(t)
// @ts-expect-error Date is not comparable with QronoDate
d.isBetween(new Date(), new Date())

// Not implemented at runtime; coercion goes through valueOf and toString.
// @ts-expect-error Qrono has no Symbol.toPrimitive
t[Symbol.toPrimitive]
// @ts-expect-error QronoDate has no Symbol.toPrimitive
d[Symbol.toPrimitive]

// A context can come first, with any value that is accepted without it.
qrono({ localtime: true }, t)
qrono.date({ localtime: true })
qrono.date({ localtime: true }, 19000)
qrono.date({ localtime: true }, t)
qrono.date({ localtime: true }, 2022, 1, 8)

// The classes are not exposed at runtime, so they are types only.
const typed: qrono.Qrono = t
const typedDate: qrono.QronoDate = d
// @ts-expect-error Qrono is not a value
console.log(typed instanceof qrono.Qrono)
// @ts-expect-error QronoDate is not a value
console.log(typedDate instanceof qrono.QronoDate)
