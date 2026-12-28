/* @ts-self-types="../types/qrono.d.ts" */
import {
  given,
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
    Object.assign(defaultContext, mergeContext(defaultContext, context))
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
  const { source, context } = takeSource(args, Qrono)
  const self = {
    nativeDate: source ? source.nativeDate() : null,
    ...mergeContext(source ? source.context() : defaultContext, context),
  }
  this[internal] = self
  const first = args[0]
  if (first == null) {
    // NOTE dist is not transpiled, so avoid `??=` which Node.js 14 cannot parse.
    self.nativeDate = self.nativeDate ?? new Date()
  } else if (first instanceof Date) {
    self.nativeDate = new Date(first.getTime())
  } else if (isString(first)) {
    parse(self, first)
  } else if (isSingleNumber(args)) {
    self.nativeDate = new Date(first)
  } else {
    set(self, toFields(args, fieldNames))
  }
}

// -----------------------------------------------------------------------------
// Private functions
// -----------------------------------------------------------------------------
// Field names in order, with the names that the native Date uses.
const nativeNames = {
  year: 'FullYear',
  month: 'Month',
  day: 'Date',
  hour: 'Hours',
  minute: 'Minutes',
  second: 'Seconds',
  millisecond: 'Milliseconds',
}
const fieldNames = Object.keys(nativeNames)
const dateFieldNames = fieldNames.slice(0, 3)
const timeFieldNames = fieldNames.slice(3)

function isContext(arg) {
  return isObject(arg) && !hasDatetimeField(arg)
}

function mergeContext(base, context) {
  return {
    localtime: context?.localtime ?? base.localtime,
    disambiguation: context?.disambiguation ?? base.disambiguation,
  }
}

// Takes the leading instance and context, in either order, out of the arguments.
function takeSource(args, type) {
  const isSource = arg => arg instanceof Qrono || arg instanceof type
  let source = isSource(args[0]) ? args.shift() : null
  const context = isContext(args[0]) ? args.shift() : null
  if (context && isSource(args[0])) {
    source = args.shift()
  }
  return { source, context }
}

function isSingleNumber(args) {
  return Number.isFinite(args[0]) && !Number.isFinite(args[1])
}

function assertIntegers(values) {
  if (!values.every(Number.isSafeInteger)) {
    throw RangeError('Should be safe integers')
  }
}

// Reads the arguments as fields: an object, an array, or numbers.
function toFields(args, names) {
  const first = args[0]
  if (isObject(first)) {
    if (!hasDatetimeField(first)) {
      throw RangeError(`Missing time field (${fieldNames.join(', ')})`)
    }
    assertIntegers(fieldNames.map(name => first[name]).filter(given))
    return first
  }
  if (!Number.isFinite(first) && !Array.isArray(first)) {
    throw TypeError(`Invalid argument ${args}`)
  }
  const values = args.flat()
  assertIntegers(values)
  if (values.length > names.length) {
    throw RangeError('Too many numbers')
  }
  return Object.fromEntries(values.map((value, i) => [names[i], value]))
}

function getField(date, name, utc) {
  return date[`get${utc}${nativeNames[name]}`]() + (name === 'month' ? 1 : 0)
}

function getFields(date, utc) {
  return fieldNames.map(name => getField(date, name, utc))
}

// UTC has no DST, so it can stand for any local time, whether it exists or not.
function toUtc([year, month, day, ...time]) {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(...time)
  return date
}

function lastDayOf(year, month) {
  return toUtc([year, month + 1, 0, 0]).getUTCDate()
}

function set(self, values) {
  const base = self.nativeDate
    ? getFields(self.nativeDate, self.localtime ? '' : 'UTC')
    : [1970, 1, 1, 0, 0, 0, 0]
  const requested = fieldNames.map((name, i) => values[name] ?? base[i])
  const expected = toUtc(requested)
  if (!self.localtime) {
    self.nativeDate = expected
    return
  }
  const [year, month, day, ...time] = requested
  const newDate = new Date(initialSafeDate.getTime())
  newDate.setFullYear(year, month - 1, day)
  newDate.setHours(...time)
  self.nativeDate = newDate
  // Midnight that nobody asked for means the start of the day: the first midnight,
  // or the first time after it if midnight is skipped.
  const isStartOfDay =
    !time.some(Boolean) && !timeFieldNames.some(name => given(values[name]))
  // Compute the offset-delta between the day before and after.
  const offsetAfter = days => {
    const date = new Date(newDate.getTime())
    date.setDate(date.getDate() + days)
    return date.getTimezoneOffset()
  }
  const adjust = offsetAfter(1) - offsetAfter(-1)
  // No DST transition nearby — nothing to resolve.
  if (isStartOfDay || self.disambiguation === 'compatible' || !adjust) {
    return
  }
  // Compute the candidate on the other side of the transition: the earlier
  // instant in a gap, the later one in an overlap.
  const another = new Date(newDate.getTime() + adjust * millisecondsPerMinute)
  // In a gap (missing time), JavaScript silently shifts the time forward.
  // In an overlap, the candidate preserves the local fields.
  const isRequested = date => +toUtc(getFields(date, '')) === +expected
  const isGap = !isRequested(newDate)
  if (!isGap && !isRequested(another)) {
    return
  }
  if (self.disambiguation === 'reject') {
    const text = expected.toISOString().slice(0, -1)
    throw new RangeError(
      `Requested local time ${text} ${isGap ? 'does not exist' : 'is ambiguous'}.`
    )
  }
  // JavaScript picks the later instant in a gap and the earlier one in an overlap.
  if (self.disambiguation === (isGap ? 'earlier' : 'later')) {
    self.nativeDate = another
  }
}

const parsePattern = new RegExp(
  // (yyyy|(+|-)yyyyyy)[[-|/]MM[[-|/]DD]], where the year 0 has no minus sign
  '^(?!-0{6})(\\d{4}|[-+]\\d{6})(?:([-/]\\d\\d?|\\d\\d)([-/]\\d\\d?|\\d\\d)?)?' +
    // [(T| )HH[:]mm[[:]ss[(.|:)SSS]]]
    '(?:[T\\s](\\d\\d?(?=:)|\\d\\d)(:\\d\\d?|\\d\\d)' +
    '(?:(:\\d\\d?|\\d\\d)(?:[.:](\\d{1,3})\\d*)?)?)?' +
    // [Z|(+|-)hh[:]mm]
    '(?:Z|([-+])(\\d\\d):?(\\d\\d))?$'
)

function parse(self, str) {
  const text = str.trim().toUpperCase()
  const matched = text.match(parsePattern) ?? []
  const number = (index, defaultValue) =>
    given(matched[index]) ? +matched[index].replace(/\D/, '') : defaultValue
  const fields = [
    +matched[1],
    number(2, 1),
    number(3, 1),
    number(4, 0),
    number(5, 0),
    number(6, 0),
    +(matched[7] ?? '').padEnd(3, '0'),
  ]
  // A time that does not exist turns into another one. 24:00 is the end of the day.
  const expected = fields.join().replace(/,24,0,0,0$/, ',0,0,0,0')
  const actual = getFields(toUtc(expected.split(',')), 'UTC').join()
  if (actual !== expected || number(9, 0) > 23 || number(10, 0) > 59) {
    throw RangeError(
      `Failed to parse '${str}'.` +
        ' Should be a real time in the format of' +
        ' (yyyy|(+|-)yyyyyy)[[-|/]MM[[-|/]DD]][(T| )HH[:]mm[[:]ss[(.|:)SSS]]][Z|(+|-)hh[:]mm]'
    )
  }
  const sign = matched[8]
  if (sign || text.endsWith('Z')) {
    const offset = number(9, 0) * minutesPerHour + number(10, 0)
    self.nativeDate = new Date(
      toUtc(fields) - (sign === '-' ? -offset : offset) * millisecondsPerMinute
    )
  } else {
    const names = given(matched[4]) ? fieldNames : dateFieldNames
    set(self, Object.fromEntries(names.map((name, i) => [name, fields[i]])))
  }
}

// -----------------------------------------------------------------------------
// Public methods
// -----------------------------------------------------------------------------
// Basic
Qrono.prototype.toString = function () {
  const { nativeDate, localtime } = this[internal]
  if (!this.valid()) {
    return 'Invalid Date'
  }
  if (!localtime) {
    return nativeDate.toISOString()
  }
  const offset = this.offset()
  const offsetText = new Date(Math.abs(offset) * millisecondsPerMinute)
    .toISOString()
    .slice(11, 16)
  return (
    toUtc(this.toArray()).toISOString().slice(0, -1) +
    (offset < 0 ? '-' : '+') +
    offsetText
  )
}

Qrono.prototype.valueOf = function () {
  return this[internal].nativeDate.valueOf()
}

Qrono.prototype.clone = function (...args) {
  return new Qrono(this, ...args)
}

Qrono.prototype.context = function (context) {
  return given(context) ? this.clone(context) : mergeContext(this[internal])
}

Qrono.prototype.nativeDate = function () {
  return new Date(this[internal].nativeDate.getTime())
}

Qrono.prototype.offset = function () {
  const { nativeDate, localtime } = this[internal]
  if (!this.valid()) {
    return NaN
  }
  return localtime ? -nativeDate.getTimezoneOffset() : 0
}

Qrono.prototype.valid = function () {
  return isValidDate(this[internal].nativeDate)
}

// Transform
function implementTransform(prototype, names) {
  prototype.toArray = function () {
    return names.map(name => this[name]())
  }
  prototype.toObject = function () {
    return Object.fromEntries(names.map(name => [name, this[name]()]))
  }
}

implementTransform(Qrono.prototype, fieldNames)

Qrono.prototype.toDate = function (...args) {
  return new QronoDate(this.clone(...args))
}

// Accessor
for (const name of fieldNames) {
  Qrono.prototype[name] = function (value) {
    const { nativeDate, localtime } = this[internal]
    return given(value)
      ? this.clone({ [name]: value })
      : getField(nativeDate, name, localtime ? '' : 'UTC')
  }
}

// Getter
Qrono.prototype.dayOfWeek = function () {
  const { nativeDate, localtime } = this[internal]
  const day = localtime ? nativeDate.getDay() : nativeDate.getUTCDay()
  return day === 0 ? sunday : day
}

Qrono.prototype.dayOfYear = function () {
  const date = this.toDate()
  return 1 + date - date.startOfYear()
}

// A week belongs to the year that its Thursday is in.
function thursdayOf(time) {
  const date = time.toDate()
  return date.valid()
    ? date.day(date.day() - date.dayOfWeek() + thursday)
    : date
}

Qrono.prototype.weekOfYear = function () {
  return Math.ceil(thursdayOf(this).dayOfYear() / daysPerWeek)
}

Qrono.prototype.yearOfWeek = function () {
  return thursdayOf(this).year()
}

Qrono.prototype.isLeapYear = function () {
  return lastDayOf(this.year(), 2) === 29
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
  return this.valid() && this.minutesInDay() !== minutesPerDay
}

Qrono.prototype.minutesInDay = function () {
  if (!this.valid()) {
    return NaN
  }
  if (!this[internal].localtime) {
    return minutesPerDay
  }
  const startOfDay = this.startOfDay()
  const nextDay = startOfDay.plus({ day: 1 }).startOfDay()
  if (startOfDay.day() === nextDay.day()) {
    return minutesPerDay
  }
  return (nextDay - startOfDay) / millisecondsPerMinute
}

Qrono.prototype.daysInMonth = function () {
  return lastDayOf(this.year(), this.month())
}

Qrono.prototype.daysInYear = function () {
  if (!this.valid()) {
    return NaN
  }
  return this.isLeapYear() ? 366 : 365
}

// December 28 is always in the last week.
Qrono.prototype.weeksInYear = function () {
  return this.toDate().clone({ month: 12, day: 28 }).weekOfYear()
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
for (const [method, sign] of [
  ['plus', 1],
  ['minus', -1],
]) {
  Qrono.prototype[method] = function (...args) {
    if (isSingleNumber(args)) {
      return this.clone(new Date(this + sign * args[0]))
    }
    const fields = toFields(args, fieldNames)
    const amount = name => sign * (fields[name] ?? 0)
    const date = this.nativeDate()
    const utc = this[internal].localtime ? '' : 'UTC'
    // Setting the date resolves the local time again, which could pick the other
    // side of a DST overlap. Leave it alone unless the date changes.
    if (amount('year') || amount('month')) {
      const year = this.year() + amount('year')
      const month = this.month() + amount('month')
      const day = Math.min(this.day(), lastDayOf(year, month))
      date[`set${utc}FullYear`](year, month - 1, day)
    }
    if (amount('day')) {
      date[`set${utc}Date`](date[`get${utc}Date`]() + amount('day'))
    }
    for (const name of timeFieldNames) {
      const native = `UTC${nativeNames[name]}`
      date[`set${native}`](date[`get${native}`]() + amount(name))
    }
    return this.clone(date)
  }
  QronoDate.prototype[method] = function (...args) {
    const { year, month, day } = isSingleNumber(args)
      ? { day: sign * Math.floor(sign * args[0]) }
      : toFields(args, dateFieldNames)
    return this.toDatetime()[method]({ year, month, day }).toDate()
  }
}

// -----------------------------------------------------------------------------
// QronoDate Class
// -----------------------------------------------------------------------------
const internalDate = Symbol()

function QronoDate(...args) {
  if (!new.target) {
    return new QronoDate(...args)
  }
  const { source, context } = takeSource(args, QronoDate)
  const base = source instanceof QronoDate ? source.toDatetime() : source
  if (isSingleNumber(args)) {
    const date = new Date(Math.floor(args[0]) * millisecondsPerDay)
    args = [getFields(date, 'UTC').slice(0, 3)]
  }
  const merged = mergeContext((base ?? Qrono).context(), context)
  // A date has no time to disambiguate, so the option must not affect the date.
  this[internalDate] = qrono(
    { ...merged, disambiguation: 'compatible' },
    ...(base ? [base] : []),
    ...args
  )
    .startOfDay()
    .context(merged)
}

QronoDate.prototype.toString = function () {
  return this.toDatetime().toString().split('T')[0]
}

QronoDate.prototype.valueOf = function () {
  // Count calendar days. Local midnight is not a whole number of days in UTC.
  return toUtc([...this.toArray(), 0]) / millisecondsPerDay
}

QronoDate.prototype.clone = function (...args) {
  return new QronoDate(this, ...args)
}

QronoDate.prototype.toDatetime = function () {
  return this[internalDate]
}

implementTransform(QronoDate.prototype, dateFieldNames)

for (const name of ['Year', 'Month']) {
  QronoDate.prototype[`startOf${name}`] = function () {
    return new QronoDate(this.toDatetime()[`startOf${name}`]())
  }
}

for (const name of dateFieldNames) {
  QronoDate.prototype[name] = function (value) {
    return given(value)
      ? this.clone({ [name]: value })
      : this.toDatetime()[name]()
  }
}
for (const method of [
  'valid',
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
    return this.toDatetime()[method]()
  }
}

QronoDate.prototype.endOfYear = function () {
  return this.clone({ month: 12, day: 31 })
}

QronoDate.prototype.endOfMonth = function () {
  return this.startOfMonth().plus({ month: 1, day: -1 })
}

implementComparison(QronoDate.prototype)
