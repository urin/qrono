/* @ts-self-types="../types/qrono.d.ts" */
import {
  has,
  given,
  fields,
  isObject,
  isString,
  isValidDate,
  hasDatetimeField,
  initialSafeDate,
  daysPerWeek,
  minutesPerDay,
  minutesPerHour,
  millisecondsPerSecond,
  millisecondsPerMinute,
  millisecondsPerDay,
  millisecondsPerWeek,
} from './helpers.js'

// -----------------------------------------------------------------------------
// Exports
// -----------------------------------------------------------------------------
const qrono = Qrono

export { qrono }

// -----------------------------------------------------------------------------
// Static
// -----------------------------------------------------------------------------
Qrono.date = QronoDate

// NOTE Must be flat object for shallow cloning.
const defaultContext = {
  localtime: false,
  disambiguation: 'compatible',
}

Qrono.context = function (context) {
  if (given(context)) {
    for (const key of fields(defaultContext)) {
      if (!given(context[key])) {
        continue
      }
      defaultContext[key] = context[key]
    }
    return this
  }
  return { ...defaultContext }
}

const monday = 1
const tuesday = 2
const wednesday = 3
const thursday = 4
const friday = 5
const saturday = 6
const sunday = 7

Object.assign(Qrono, {
  monday,
  tuesday,
  wednesday,
  thursday,
  friday,
  saturday,
  sunday,
})

// -----------------------------------------------------------------------------
// Constructor
// -----------------------------------------------------------------------------
const internal = Symbol()

function Qrono(...args) {
  if (!new.target) {
    return new Qrono(...args)
  }
  const self = {
    // properties
    nativeDate: null,
    localtime: false,
    disambiguation: 'compatible',
    // methods
    set,
    parse,
    valid,
    context,
    getNative,
  }
  this[internal] = self

  // Construction
  self.context(defaultContext)
  if (args[0] instanceof Qrono) {
    const source = args.shift()
    self.nativeDate = source.nativeDate()
    self.context(source.context())
  }
  if (isContext(args[0])) {
    const context = args.shift()
    if (args[0] instanceof Qrono) {
      const source = args.shift()
      self.nativeDate = source.nativeDate()
      self.context(source.context())
    }
    self.context(context)
  }
  const first = args[0]
  const second = args[1]
  if (first == null) {
    // NOTE dist is not transpiled, so avoid `??=` which Node.js 14 cannot parse.
    self.nativeDate = self.nativeDate ?? new Date()
  } else if (first instanceof Date) {
    self.nativeDate = new Date(first.getTime())
  } else if (isString(first)) {
    self.parse(first)
  } else if (isObject(first)) {
    if (!hasDatetimeField(first)) {
      throw RangeError(
        'Missing time field' +
          ' (year, minute, day, hour, minute, second or millisecond)'
      )
    }
    self.set(first)
  } else if (Number.isFinite(first) && !Number.isFinite(second)) {
    self.nativeDate = new Date(first)
  } else if (Number.isFinite(first) || Array.isArray(first)) {
    const flat = args.flat()
    const values = flat.filter(v => Number.isSafeInteger(v))
    if (values.length !== flat.length) {
      throw RangeError('Should be safe integers')
    }
    if (values.length > 7) {
      throw RangeError('Too many numbers')
    }
    self.set({
      year: values[0],
      month: values[1],
      day: values[2],
      hour: values[3],
      minute: values[4],
      second: values[5],
      millisecond: values[6],
    })
  } else {
    throw TypeError(`Invalid argument ${args}`)
  }
  return this
}

// -----------------------------------------------------------------------------
// Private methods
// -----------------------------------------------------------------------------
function isContext(arg) {
  return isObject(arg) && !hasDatetimeField(arg)
}

function valid() {
  return isValidDate(this.nativeDate)
}

function context(arg) {
  if (!arg) {
    return { localtime: this.localtime, disambiguation: this.disambiguation }
  }
  if (given(arg.localtime)) this.localtime = arg.localtime
  if (given(arg.disambiguation)) this.disambiguation = arg.disambiguation
  return this
}

function getNative(name) {
  return this.nativeDate[`get${this.localtime ? '' : 'UTC'}${name}`]()
}

function set(values) {
  const args = { ...values }
  args.month = args.month == null ? undefined : args.month - 1
  if (!this.localtime) {
    const baseDate = this.nativeDate ?? new Date(0)
    const newDate = new Date(0)
    newDate.setUTCFullYear(
      args.year ?? baseDate.getUTCFullYear(),
      args.month ?? baseDate.getUTCMonth(),
      args.day ?? baseDate.getUTCDate()
    )
    newDate.setUTCHours(
      args.hour ?? baseDate.getUTCHours(),
      args.minute ?? baseDate.getUTCMinutes(),
      args.second ?? baseDate.getUTCSeconds(),
      args.millisecond ?? baseDate.getUTCMilliseconds()
    )
    this.nativeDate = newDate
    return this
  }
  const baseDate = this.nativeDate ?? new Date(1970, 0) // 1970-01-01T00:00:00.000
  const newDate = new Date(initialSafeDate.getTime())
  const requested = {
    year: args.year ?? baseDate.getFullYear(),
    month: args.month ?? baseDate.getMonth(),
    day: args.day ?? baseDate.getDate(),
    hour: args.hour ?? baseDate.getHours(),
    minute: args.minute ?? baseDate.getMinutes(),
    second: args.second ?? baseDate.getSeconds(),
    millisecond: args.millisecond ?? baseDate.getMilliseconds(),
  }
  // Midnight that nobody asked for means the start of the day: the first midnight,
  // or the first time after it if midnight is skipped.
  const isStartOfDay = ['hour', 'minute', 'second', 'millisecond'].every(
    key => !given(values[key]) && !requested[key]
  )
  const disambig = isStartOfDay ? 'compatible' : this.disambiguation
  newDate.setFullYear(requested.year, requested.month, requested.day)
  newDate.setHours(
    requested.hour,
    requested.minute,
    requested.second,
    requested.millisecond
  )
  // Compute the offset-delta between the day before and after.
  const numeric = newDate.getTime()
  const nextDay = new Date(numeric)
  nextDay.setDate(newDate.getDate() + 1)
  const prevDay = new Date(numeric)
  prevDay.setDate(newDate.getDate() - 1)
  const adjust = nextDay.getTimezoneOffset() - prevDay.getTimezoneOffset()
  // No DST transition nearby — nothing to resolve.
  if (disambig === 'compatible' || adjust === 0 || !isValidDate(newDate)) {
    this.nativeDate = newDate
    return this
  }
  // Detect whether the constructed Date landed in a DST gap (missing time).
  // In a gap, JavaScript silently shifts the time forward.
  // UTC has no gap, so it tells which fields the requested values stand for,
  // even if they overflow (e.g. 90 minutes).
  const expected = new Date(0)
  expected.setUTCFullYear(requested.year, requested.month, requested.day)
  expected.setUTCHours(
    requested.hour,
    requested.minute,
    requested.second,
    requested.millisecond
  )
  const isGap =
    expected.getUTCDate() !== newDate.getDate() ||
    expected.getUTCHours() !== newDate.getHours() ||
    expected.getUTCMinutes() !== newDate.getMinutes()
  // Compute the candidate on the other side of the transition: the earlier
  // instant in a gap, the later one in an overlap.
  // Verify the candidate actually preserves the original local fields.
  // If it doesn't, the time isn't truly in an overlap.
  const adjustedUTC = new Date(
    new Date(numeric).setUTCMinutes(newDate.getUTCMinutes() + adjust)
  )
  const isOverlap =
    adjustedUTC.getDate() === newDate.getDate() &&
    adjustedUTC.getHours() === newDate.getHours() &&
    adjustedUTC.getMinutes() === newDate.getMinutes()
  if (!isGap && !isOverlap) {
    this.nativeDate = newDate
    return this
  }
  if (disambig === 'reject') {
    const time = expected.toISOString().slice(0, -1)
    throw new RangeError(
      `Requested local time ${time} ${isGap ? 'does not exist' : 'is ambiguous'}.`
    )
  }
  // JavaScript picks the later instant in a gap and the earlier one in an overlap.
  this.nativeDate =
    disambig === (isOverlap ? 'earlier' : 'later') ? newDate : adjustedUTC
  return this
}

const parsePattern = new RegExp(
  // yyyy[[-|/]MM[[-|/]DD]]
  '^(\\d{4})(?:([-/]\\d\\d?|\\d\\d)([-/]\\d\\d?|\\d\\d)?)?' +
    // [(T| )HH[:]mm[[:]ss[(.|:)SSS]]]
    '(?:[T\\s](\\d\\d?(?=:)|\\d\\d)(:\\d\\d?|\\d\\d)' +
    '(?:(:\\d\\d?|\\d\\d)(?:[.:](\\d{1,3})\\d*)?)?)?' +
    // [Z|(+|-)hh[:]mm]
    '(?:Z|([-+])(\\d\\d):?(\\d\\d))?$'
)

function parse(str) {
  const text = str.trim().toUpperCase()
  const matched = text.match(parsePattern)
  const number = (index, defaultValue) =>
    given(matched[index]) ? +matched[index].replace(/\D/, '') : defaultValue
  const values = matched && {
    year: number(1),
    month: number(2, 1),
    day: number(3, 1),
    hour: number(4, 0),
    minute: number(5, 0),
    second: number(6, 0),
    millisecond: +(matched[7] ?? '').padEnd(3, '0'),
  }
  if (
    !values ||
    !isRealTime(values) ||
    !(number(9, 0) < 24 && number(10, 0) < 60)
  ) {
    throw RangeError(
      `Failed to parse '${str}'.` +
        ' Should be a real time in the format of' +
        ' yyyy[[-|/]MM[[-|/]DD]][(T| )HH[:]mm[[:]ss[(.|:)SSS]]][Z|(+|-)hh[:]mm]'
    )
  }
  const sign = matched[8]
  if (sign || text.endsWith('Z')) {
    const utc = new Qrono({ localtime: false }, values)
    const offset = number(9, 0) * minutesPerHour + number(10, 0)
    this.nativeDate = new Date(
      utc - (sign === '-' ? -offset : offset) * millisecondsPerMinute
    )
  } else if (given(matched[4])) {
    this.set(values)
  } else {
    this.set({ year: values.year, month: values.month, day: values.day })
  }
  return this
}

function isRealTime({ year, month, day, hour, minute, second, millisecond }) {
  const lastDay = new Date(0)
  lastDay.setUTCFullYear(year, month, 0)
  return (
    1 <= month &&
    month <= 12 &&
    1 <= day &&
    day <= lastDay.getUTCDate() &&
    minute < 60 &&
    second < 60 &&
    // 24:00 is the end of the day.
    (hour < 24 || (hour === 24 && !minute && !second && !millisecond))
  )
}

// -----------------------------------------------------------------------------
// Public methods
// -----------------------------------------------------------------------------
const pad0 = (v, n) => String(v).padStart(n, '0')

// ISO 8601 expands years outside 0000–9999 to a sign and 6 digits.
const yearText = year =>
  year < 0 || 9999 < year
    ? `${year < 0 ? '-' : '+'}${pad0(Math.abs(year), 6)}`
    : pad0(year, 4)

// Basic
Qrono.prototype.toString = function () {
  if (this[internal].localtime) {
    const t = this[internal].nativeDate
    const offset = -t.getTimezoneOffset()
    const offsetAbs = Math.abs(offset)
    return (
      `${yearText(t.getFullYear())}-` +
      `${pad0(t.getMonth() + 1, 2)}-` +
      `${pad0(t.getDate(), 2)}T` +
      `${pad0(t.getHours(), 2)}:` +
      `${pad0(t.getMinutes(), 2)}:` +
      `${pad0(t.getSeconds(), 2)}.` +
      `${pad0(t.getMilliseconds(), 3)}` +
      `${offset >= 0 ? '+' : '-'}` +
      `${pad0(Math.trunc(offsetAbs / minutesPerHour), 2)}:` +
      `${pad0(offsetAbs % minutesPerHour, 2)}`
    )
  }
  return this[internal].nativeDate.toISOString()
}

Qrono.prototype.valueOf = function () {
  return this[internal].nativeDate.valueOf()
}

Qrono.prototype.clone = function (...args) {
  return new Qrono(this, ...args)
}

Qrono.prototype.context = function (context) {
  return given(context)
    ? this.clone(context)
    : {
        localtime: this[internal].localtime,
        disambiguation: this[internal].disambiguation,
      }
}

Qrono.prototype.nativeDate = function () {
  return new Date(this[internal].nativeDate.getTime())
}

Qrono.prototype.offset = function () {
  return this[internal].localtime
    ? -this[internal].nativeDate.getTimezoneOffset()
    : 0
}

Qrono.prototype.valid = function () {
  return this[internal].valid()
}

// Transform
Qrono.prototype.toObject = function () {
  return {
    year: this.year(),
    month: this.month(),
    day: this.day(),
    hour: this.hour(),
    minute: this.minute(),
    second: this.second(),
    millisecond: this.millisecond(),
  }
}

Qrono.prototype.toArray = function () {
  return [
    this.year(),
    this.month(),
    this.day(),
    this.hour(),
    this.minute(),
    this.second(),
    this.millisecond(),
  ]
}

Qrono.prototype.toDate = function (...args) {
  return new QronoDate(this.clone(...args))
}

// Accessor
for (const [field, native, base] of [
  ['year', 'FullYear', 0],
  ['month', 'Month', 1],
  ['day', 'Date', 0],
  ['hour', 'Hours', 0],
  ['minute', 'Minutes', 0],
  ['second', 'Seconds', 0],
  ['millisecond', 'Milliseconds', 0],
]) {
  Qrono.prototype[field] = function (value) {
    return given(value)
      ? this.clone({ [field]: value })
      : this[internal].getNative(native) + base
  }
}

// Getter
Qrono.prototype.dayOfWeek = function () {
  return 1 + ((this[internal].getNative('Day') - 1 + daysPerWeek) % daysPerWeek)
}

Qrono.prototype.dayOfYear = function () {
  const date = this.toDate()
  return 1 + date - date.startOfYear()
}

Qrono.prototype.weekOfYear = function () {
  const date = this.toDate()
  const theThursday = date.day(date.day() - date.dayOfWeek() + thursday)
  const startOfYear = theThursday.startOfYear()
  const firstThursday =
    startOfYear.dayOfWeek() === thursday
      ? startOfYear
      : startOfYear.day(
          1 + ((thursday - startOfYear.dayOfWeek() + daysPerWeek) % daysPerWeek)
        )
  return 1 + Math.ceil((theThursday - firstThursday) / daysPerWeek)
}

Qrono.prototype.yearOfWeek = function () {
  const date = this.toDate()
  return date.day(date.day() - date.dayOfWeek() + thursday).year()
}

Qrono.prototype.isLeapYear = function () {
  const year = this.year()
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
}

Qrono.prototype.hasOffsetChangeInYear = function () {
  if (!this[internal].localtime || !this.valid()) {
    return false
  }
  // Look at every day, since a change can last only a few weeks (e.g. Ramadan in
  // Morocco), and at the end of the last day.
  const year = this.year()
  const date = this.startOfYear().nativeDate()
  const offset = date.getTimezoneOffset()
  while (date.getFullYear() === year) {
    if (date.getTimezoneOffset() !== offset) return true
    date.setDate(date.getDate() + 1)
  }
  return new Date(date.getTime() - 1).getTimezoneOffset() !== offset
}

Qrono.prototype.isInDst = function () {
  if (!this[internal].localtime) return false
  // DST is ahead of the standard time both before and after it. Requiring both
  // within a year tells it from a move of the standard time itself.
  const offsetAt = time => -new Date(time).getTimezoneOffset()
  const isAheadOf = direction => {
    for (let week = 1; week <= 52; week++) {
      const time = this + direction * week * millisecondsPerWeek
      if (offsetAt(time) < this.offset()) return true
    }
    return false
  }
  return isAheadOf(-1) && isAheadOf(1)
}

Qrono.prototype.hasOffsetChangeInDay = function () {
  if (!this[internal].localtime) {
    return false
  }
  return this.minutesInDay() !== minutesPerDay
}

Qrono.prototype.minutesInDay = function () {
  if (!this[internal].localtime) {
    return minutesPerDay
  }
  const startOfDay = this.context({ disambiguation: 'compatible' }).startOfDay()
  const nextDay = startOfDay.plus({ day: 1 }).startOfDay()
  if (startOfDay.day() === nextDay.day()) {
    return minutesPerDay
  }
  return (nextDay - startOfDay) / millisecondsPerMinute
}

Qrono.prototype.daysInMonth = function () {
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  const month = this.month()
  return days[month - 1] + (this.isLeapYear() && month === 2 ? 1 : 0)
}

Qrono.prototype.daysInYear = function () {
  return this.isLeapYear() ? 366 : 365
}

Qrono.prototype.weeksInYear = function () {
  const endOfYear = this.toDate().endOfYear()
  const endOfLastYear = endOfYear.minus({ year: 1 })
  if (
    endOfYear.dayOfWeek() === thursday ||
    endOfLastYear.dayOfWeek() === wednesday
  ) {
    return 53
  }
  return 52
}

// The start does not depend on the disambiguation option: if midnight is skipped,
// it is the first time after that.
for (const [name, fields] of [
  ['Year', { month: 1, day: 1 }],
  ['Month', { day: 1 }],
  ['Day', {}],
]) {
  Qrono.prototype[`startOf${name}`] = function () {
    const start = this.clone(
      { disambiguation: 'compatible' },
      { ...fields, hour: 0, minute: 0, second: 0, millisecond: 0 }
    )
    // Pass instants to clone() as Date: a number must be finite, but an invalid
    // date has to stay invalid instead of throwing.
    return this.clone(start.nativeDate())
  }
}

// Hours and smaller units are subtracted from the instant itself. Resolving the
// local time again could pick the other side of a DST overlap.
Qrono.prototype.startOfHour = function () {
  const start = this.startOfMinute()
  const result = start.clone(
    new Date(start - start.minute() * millisecondsPerMinute)
  )
  // A transition within the hour (e.g. 30 minutes on Lord Howe Island)
  return result.minute() === 0
    ? result
    : this.clone({ minute: 0, second: 0, millisecond: 0 })
}

Qrono.prototype.startOfMinute = function () {
  const start = this.startOfSecond()
  return start.clone(new Date(start - start.second() * millisecondsPerSecond))
}

Qrono.prototype.startOfSecond = function () {
  return this.clone(new Date(this - this.millisecond()))
}

function implementComparison(prototype) {
  Object.assign(prototype, {
    isSame(another) {
      return +this === +another
    },
    isBefore(another) {
      return this < another
    },
    isAfter(another) {
      return this > another
    },
    isSameOrBefore(another) {
      return this <= another
    },
    isSameOrAfter(another) {
      return this >= another
    },
    isBetween(a, b) {
      return (a <= this && this <= b) || (b <= this && this <= a)
    },
  })
}

implementComparison(Qrono.prototype)

// Calculation
Qrono.prototype.plus = function (...args) {
  return plus.call(this, 1, ...args)
}

Qrono.prototype.minus = function (...args) {
  return plus.call(this, -1, ...args)
}

function plus(sign, ...args) {
  const arg0 = args[0]
  const arg1 = args[1]
  if (Number.isFinite(arg0) && !Number.isFinite(arg1)) {
    return this.clone(this.valueOf() + sign * arg0)
  }
  let timeFields = null
  if (isObject(arg0)) {
    if (!hasDatetimeField(arg0)) {
      throw RangeError(
        'Missing time field' +
          ' (year, minute, day, hour, minute, second or millisecond)'
      )
    }
    timeFields = arg0
  } else if (Number.isFinite(arg0) || Array.isArray(arg0)) {
    const flat = args.flat()
    const values = flat.filter(v => Number.isSafeInteger(v))
    if (values.length !== flat.length) {
      throw RangeError('Should be safe integers')
    }
    if (values.length > 7) {
      throw RangeError('Too many numbers')
    }
    timeFields = {
      year: values[0],
      month: values[1],
      day: values[2],
      hour: values[3],
      minute: values[4],
      second: values[5],
      millisecond: values[6],
    }
  } else {
    throw TypeError()
  }
  const date = this.nativeDate()
  const utc = this[internal].localtime ? '' : 'UTC'
  // Setting the date resolves the local time again, which could pick the other
  // side of a DST overlap. Leave it alone unless the date changes.
  if (timeFields.year || timeFields.month) {
    const year = this.year() + sign * (timeFields.year ?? 0)
    const month = this.month() + sign * (timeFields.month ?? 0)
    const endOfMonth = new Date(date.getTime())
    endOfMonth[`set${utc}FullYear`](year, month, 0)
    const lastDay = endOfMonth[`get${utc}Date`]()
    if (lastDay < this.day()) {
      date[`set${utc}FullYear`](
        endOfMonth[`get${utc}FullYear`](),
        endOfMonth[`get${utc}Month`](),
        lastDay
      )
    } else {
      date[`set${utc}FullYear`](year, month - 1)
    }
  }
  if (timeFields.day) {
    date[`set${utc}Date`](date[`get${utc}Date`]() + sign * timeFields.day)
  }
  for (const [key, nativeKey] of [
    ['hour', 'Hours'],
    ['minute', 'Minutes'],
    ['second', 'Seconds'],
    ['millisecond', 'Milliseconds'],
  ]) {
    if (!has(timeFields, key) || timeFields[key] == null) {
      continue
    }
    date[`setUTC${nativeKey}`](
      date[`getUTC${nativeKey}`]() + sign * timeFields[key]
    )
  }
  return this.clone(date)
}

// -----------------------------------------------------------------------------
// QronoDate Class
// -----------------------------------------------------------------------------
const internalDate = Symbol()

function QronoDate(...args) {
  if (!new.target) {
    return new QronoDate(...args)
  }
  const self = { datetime: null }
  this[internalDate] = self
  const isSource = arg => arg instanceof QronoDate || arg instanceof Qrono
  let source = isSource(args[0]) ? args.shift() : null
  let override = {}
  if (isContext(args[0])) {
    override = args.shift()
    source = isSource(args[0]) ? args.shift() : source
  }
  if (source instanceof QronoDate) {
    source = source[internalDate].datetime
  }
  const first = args[0]
  const second = args[1]
  if (Number.isFinite(first) && !Number.isFinite(second)) {
    const utc = new Date(Math.floor(first) * millisecondsPerDay)
    args[0] = {
      year: utc.getUTCFullYear(),
      month: utc.getUTCMonth() + 1,
      day: utc.getUTCDate(),
    }
  }
  const context = (source ?? qrono()).context(override).context()
  // A date has no time to disambiguate, so the option must not affect the date.
  self.datetime = qrono(
    { ...context, disambiguation: 'compatible' },
    ...(source ? [source] : []),
    ...args
  )
    .startOfDay()
    .context(context)
  return this
}

QronoDate.prototype.toString = function () {
  return this[internalDate].datetime.toString().split('T')[0]
}

QronoDate.prototype.valueOf = function () {
  // Count calendar days. Local midnight is not a whole number of days in UTC.
  const [year, month, day] = this.toArray()
  return new Date(0).setUTCFullYear(year, month - 1, day) / millisecondsPerDay
}

QronoDate.prototype.valid = function () {
  return this[internalDate].datetime.valid()
}

QronoDate.prototype.clone = function (...args) {
  return new QronoDate(this, ...args)
}

QronoDate.prototype.toDatetime = function () {
  return this[internalDate].datetime
}

QronoDate.prototype.toObject = function () {
  return {
    year: this.year(),
    month: this.month(),
    day: this.day(),
  }
}

QronoDate.prototype.toArray = function () {
  return [this.year(), this.month(), this.day()]
}

for (const name of ['Year', 'Month']) {
  QronoDate.prototype[`startOf${name}`] = function () {
    return new QronoDate(this[internalDate].datetime[`startOf${name}`]())
  }
}

for (const field of ['year', 'month', 'day']) {
  QronoDate.prototype[field] = function (value) {
    if (given(value)) {
      return this.clone({ [field]: value })
    }
    return this[internalDate].datetime[field]()
  }
}
for (const method of [
  'dayOfWeek',
  'dayOfYear',
  'weekOfYear',
  'yearOfWeek',
  'isLeapYear',
  'daysInMonth',
  'daysInYear',
  'weeksInYear',
  'minutesInDay',
  'hasOffsetChangeInYear',
  'hasOffsetChangeInDay',
]) {
  QronoDate.prototype[method] = function () {
    return this[internalDate].datetime[method]()
  }
}

QronoDate.prototype.endOfYear = function () {
  return this.clone({ month: 12, day: 31 })
}

QronoDate.prototype.endOfMonth = function () {
  return this.clone({ day: this.daysInMonth() })
}

implementComparison(QronoDate.prototype)

QronoDate.prototype.plus = function (...args) {
  return plusDate.call(this, 1, ...args)
}

QronoDate.prototype.minus = function (...args) {
  return plusDate.call(this, -1, ...args)
}

function plusDate(sign, ...args) {
  const arg0 = args[0]
  const arg1 = args[1]
  const datetime = this[internalDate].datetime
  if (Number.isFinite(arg0) && !Number.isFinite(arg1)) {
    return datetime.plus({ day: sign * arg0 }).toDate()
  }
  let timeFields = null
  if (isObject(arg0) && hasDatetimeField(arg0)) {
    timeFields = {
      year: sign * (arg0.year ?? 0),
      month: sign * (arg0.month ?? 0),
      day: sign * (arg0.day ?? 0),
    }
  } else if (Number.isFinite(arg0)) {
    if (args.length > 3) {
      throw RangeError('Too many arguments')
    }
    timeFields = {
      year: sign * arg0,
      month: sign * (arg1 ?? 0),
      day: sign * (args[2] ?? 0),
    }
  } else if (Array.isArray(arg0)) {
    if (arg0.length > 3) {
      throw RangeError('Too many elements')
    }
    timeFields = {
      year: sign * (arg0[0] ?? 0),
      month: sign * (arg0[1] ?? 0),
      day: sign * (arg0[2] ?? 0),
    }
  } else {
    throw TypeError()
  }
  return datetime.plus(timeFields).toDate()
}
