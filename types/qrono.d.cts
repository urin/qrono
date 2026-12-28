export { qrono }

/**
 * Creates a new Qrono instance.
 * @param date - A native Date to initialize the Qrono instance with.
 * @returns A new Qrono instance.
 * @example
 * qrono('2021-08-31 12:34')
 */
declare function qrono(date?: Date): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @param date - A millisecond timestamp (Unix epoch ms).
 * @returns A new Qrono instance.
 */
declare function qrono(date?: number): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @param date - A date-time string.
 * @returns A new Qrono instance.
 */
declare function qrono(date?: string): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @param date - Another Qrono instance to clone.
 * @returns A new Qrono instance.
 */
declare function qrono(date?: qrono.Qrono): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @param date - An array of time fields: `[year, month, day, hour, minute, second, millisecond]`.
 * @returns A new Qrono instance.
 */
declare function qrono(date?: qrono.TimeTuple): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @param date - An object of time fields.
 * @returns A new Qrono instance.
 */
declare function qrono(date?: qrono.TimeFields): qrono.Qrono

/**
 * Creates a new Qrono instance.
 * @returns A new Qrono instance.
 * @example
 * qrono(2022, 12, 31, 15, 23, 11, 321)
 */
declare function qrono(
  year: number,
  month: number,
  day?: number,
  hour?: number,
  minute?: number,
  second?: number,
  millisecond?: number
): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - A native Date to initialize the Qrono instance with.
 * @returns A new Qrono instance.
 * @example
 * qrono({ localtime: true }, '2021-08-31 12:34').toString() === '2021-08-31T12:34.000-04:00'
 */
declare function qrono(context: qrono.Context, date?: Date): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - A millisecond timestamp (Unix epoch ms).
 * @returns A new Qrono instance.
 */
declare function qrono(context: qrono.Context, date?: number): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - A date-time string.
 * @returns A new Qrono instance.
 */
declare function qrono(context: qrono.Context, date?: string): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - Another Qrono instance to clone.
 * @returns A new Qrono instance.
 */
declare function qrono(context: qrono.Context, date?: qrono.Qrono): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - An array of time fields: `[year, month, day, hour, minute, second, millisecond]`.
 * @returns A new Qrono instance.
 */
declare function qrono(
  context: qrono.Context,
  date?: qrono.TimeTuple
): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @param date - An object of time fields.
 * @returns A new Qrono instance.
 */
declare function qrono(
  context: qrono.Context,
  date?: qrono.TimeFields
): qrono.Qrono

/**
 * Creates a new Qrono instance with a specific context.
 * @param context - The context to initialize the Qrono instance with.
 * @returns A new Qrono instance.
 */
declare function qrono(
  context: qrono.Context,
  year: number,
  month: number,
  day?: number,
  hour?: number,
  minute?: number,
  second?: number,
  millisecond?: number
): qrono.Qrono

declare namespace qrono {
  type DateTuple = [] | [number] | [number, number] | [number, number, number]
  type TimeTuple =
    | []
    | [number]
    | [number, number]
    | [number, number, number]
    | [number, number, number, number]
    | [number, number, number, number, number]
    | [number, number, number, number, number, number]
    | [number, number, number, number, number, number, number]

  export const monday: 1
  export const tuesday: 2
  export const wednesday: 3
  export const thursday: 4
  export const friday: 5
  export const saturday: 6
  export const sunday: 7

  /**
   * Creates a new QronoDate instance.
   * @param date - A native Date to initialize the QronoDate instance with.
   * @returns A new QronoDate instance.
   * @example
   * qrono.date('2000-01-02')
   */
  export function date(date?: Date): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param date - A day count since the Unix epoch. A single number is days, not a year; use two or more numbers for year, month and day.
   * @returns A new QronoDate instance.
   */
  export function date(date?: number): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param date - A date string.
   * @returns A new QronoDate instance.
   */
  export function date(date?: string): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param date - Another Qrono instance to derive the date from.
   * @returns A new QronoDate instance.
   */
  export function date(date?: qrono.Qrono): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param date - An array of date fields: `[year, month, day]`.
   * @returns A new QronoDate instance.
   */
  export function date(date?: DateTuple): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param date - An object of date fields.
   * @returns A new QronoDate instance.
   */
  export function date(date?: qrono.DateFields): QronoDate

  /**
   * Creates a new QronoDate instance.
   * @param year
   * @param month
   * @param day
   * @returns A new QronoDate instance.
   */
  export function date(year: number, month: number, day?: number): QronoDate

  /**
   * Creates a new QronoDate instance with a specific context.
   * @param context - The context to initialize the QronoDate instance with.
   * @param date - Any value accepted without a context. A single number is a day count since the Unix epoch.
   * @returns A new QronoDate instance.
   */
  export function date(
    context: Context,
    date?: Date | number | string | Qrono | DateTuple | DateFields
  ): QronoDate

  /**
   * Creates a new QronoDate instance with a specific context.
   * @param context - The context to initialize the QronoDate instance with.
   * @param year
   * @param month
   * @param day
   * @returns A new QronoDate instance.
   */
  export function date(
    context: Context,
    year: number,
    month: number,
    day?: number
  ): QronoDate

  /**
   * Returns the current global context.
   */
  export function context(): ResolvedContext

  /**
   * Sets the context.
   * @param context - The global context to set.
   * @returns The qrono object.
   */
  export function context(context: Context): typeof qrono

  /**
   * The four disambiguation options for resolving ambiguous local times,
   * mirroring the Temporal API.
   *
   * - `'compatible'`: Gap → later (JS native forward-shift). Overlap → earlier (DST side).
   * - `'earlier'`:    The earlier instant. Gap → standard-time side. Overlap → DST side.
   * - `'later'`:      The later instant. Gap → DST side. Overlap → standard-time side.
   * - `'reject'`:     Throws `RangeError` if the time falls in a gap or overlap.
   *
   * A date without a time always means the start of that day, whichever option is set.
   */
  export type Disambiguation = 'compatible' | 'earlier' | 'later' | 'reject'

  export type Context = {
    localtime?: boolean | undefined
    disambiguation?: Disambiguation | undefined
  }

  export type ResolvedContext = {
    localtime: boolean
    disambiguation: Disambiguation
  }

  export type TimeFields = {
    year?: number | undefined
    month?: number | undefined
    day?: number | undefined
    hour?: number | undefined
    minute?: number | undefined
    second?: number | undefined
    millisecond?: number | undefined
  }

  export type DateFields = {
    year?: number | undefined
    month?: number | undefined
    day?: number | undefined
  }

  // Qrono counts milliseconds and QronoDate counts days, so they do not mix.
  type Comparable = Qrono | number | Date
  type DateComparable = QronoDate | number

  export interface Qrono {
    /**
     * Returns the string representation of the Qrono instance.
     */
    toString(): string

    /**
     * Returns the numeric value of the Qrono instance.
     */
    valueOf(): number

    /**
     * Returns a copy, optionally applying constructor arguments
     * (context, time fields, string, timestamp, or year/month/... fields)
     * on top of this instance.
     */
    clone(): Qrono
    clone(context: Context): Qrono
    clone(fields: TimeFields): Qrono
    clone(date: Date | string): Qrono
    clone(milliseconds: number): Qrono
    clone(
      year: number,
      month: number,
      day?: number,
      hour?: number,
      minute?: number,
      second?: number,
      millisecond?: number
    ): Qrono
    clone(fields: TimeTuple): Qrono

    /**
     * Returns the context of the Qrono instance.
     */
    context(): ResolvedContext

    /**
     * Sets the context of the Qrono instance.
     * @param context - The context to set.
     * @returns The Qrono instance.
     */
    context(context: Context): Qrono

    /**
     * Returns the native `Date` object of the Qrono instance.
     */
    nativeDate(): Date

    /**
     * Returns the time zone offset of the Qrono instance in minutes.
     * A positive value indicates that the base time is ahead of UTC, and a negative value indicates that it is behind UTC.
     * This is the opposite sign convention of Date.prototype.getTimezoneOffset in JavaScript.
     */
    offset(): number

    /**
     * Returns whether the Qrono instance is valid.
     */
    valid(): boolean

    /**
     * Returns the object representation of the Qrono instance.
     */
    toObject(): {
      year: number
      month: number
      day: number
      hour: number
      minute: number
      second: number
      millisecond: number
    }

    /**
     * Returns the array representation of the Qrono instance.
     */
    toArray(): [number, number, number, number, number, number, number]

    /**
     * Returns the QronoDate instance of the Qrono instance.
     */
    toDate(): QronoDate
    toDate(context: Context): QronoDate
    toDate(fields: TimeFields): QronoDate

    /**
     * Returns the year of the Qrono instance.
     */
    year(): number

    /**
     * Sets the year of the Qrono instance.
     * @param value - The year to set.
     * @returns The Qrono instance.
     */
    year(value: number): Qrono

    /**
     * Returns the month of the Qrono instance.
     */
    month(): number

    /**
     * Sets the month of the Qrono instance.
     * @param value - The month to set.
     * @returns The Qrono instance.
     */
    month(value: number): Qrono

    /**
     * Returns the day of the Qrono instance.
     */
    day(): number

    /**
     * Sets the day of the Qrono instance.
     * @param value - The day to set.
     * @returns The Qrono instance.
     */
    day(value: number): Qrono

    /**
     * Returns the hour of the Qrono instance.
     */
    hour(): number

    /**
     * Sets the hour of the Qrono instance.
     * @param value - The hour to set.
     * @returns The Qrono instance.
     */
    hour(value: number): Qrono

    /**
     * Returns the minute of the Qrono instance.
     */
    minute(): number

    /**
     * Sets the minute of the Qrono instance.
     * @param value - The minute to set.
     * @returns The Qrono instance.
     */
    minute(value: number): Qrono

    /**
     * Returns the second of the Qrono instance.
     */
    second(): number

    /**
     * Sets the second of the Qrono instance.
     * @param value - The second to set.
     * @returns The Qrono instance.
     */
    second(value: number): Qrono

    /**
     * Returns the millisecond of the Qrono instance.
     */
    millisecond(): number

    /**
     * Sets the millisecond of the Qrono instance.
     * @param value - The millisecond to set.
     * @returns The Qrono instance.
     */
    millisecond(value: number): Qrono

    /**
     * Returns the day of the week of the Qrono instance.
     */
    dayOfWeek(): 1 | 2 | 3 | 4 | 5 | 6 | 7

    /**
     * Returns the day of the year of the Qrono instance.
     */
    dayOfYear(): number

    /**
     * Returns the week of the year of the Qrono instance.
     */
    weekOfYear(): number

    /**
     * Returns the year of the week of the Qrono instance.
     */
    yearOfWeek(): number

    /**
     * Returns whether the Qrono instance is in a leap year.
     */
    isLeapYear(): boolean

    /**
     * Returns whether the Qrono instance has daylight saving time in the year.
     */
    hasOffsetChangeInYear(): boolean

    /**
     * Returns whether the Qrono instance is in daylight saving time.
     */
    isInDst(): boolean

    /**
     * Returns whether the Qrono instance is on a daylight saving time transition day.
     */
    hasOffsetChangeInDay(): boolean

    /**
     * Returns the number of minutes in the day of the Qrono instance.
     */
    minutesInDay(): number

    /**
     * Returns the number of days in the month of the Qrono instance.
     */
    daysInMonth(): number

    /**
     * Returns the number of days in the year of the Qrono instance.
     */
    daysInYear(): number

    /**
     * Returns the number of weeks in the year of the Qrono instance.
     */
    weeksInYear(): number

    /**
     * Returns a new Qrono instance representing the start of the year.
     */
    startOfYear(): Qrono

    /**
     * Returns a new Qrono instance representing the start of the month.
     */
    startOfMonth(): Qrono

    /**
     * Returns a new Qrono instance representing the start of the day.
     */
    startOfDay(): Qrono

    /**
     * Returns a new Qrono instance representing the start of the hour.
     */
    startOfHour(): Qrono

    /**
     * Returns a new Qrono instance representing the start of the minute.
     */
    startOfMinute(): Qrono

    /**
     * Returns a new Qrono instance representing the start of the second.
     */
    startOfSecond(): Qrono

    /**
     * Returns whether the Qrono instance is the same as another.
     * @param another - The other instance to compare.
     * @returns True if the instances are the same, false otherwise.
     */
    isSame(another: Comparable): boolean

    /**
     * Returns whether the Qrono instance is before another.
     * @param another - The other instance to compare.
     * @returns True if the instance is before the other, false otherwise.
     */
    isBefore(another: Comparable): boolean

    /**
     * Returns whether the Qrono instance is after another.
     * @param another - The other instance to compare.
     * @returns True if the instance is after the other, false otherwise.
     */
    isAfter(another: Comparable): boolean

    /**
     * Returns whether the Qrono instance is the same or before another.
     * @param another - The other instance to compare.
     * @returns True if the instance is the same or before the other, false otherwise.
     */
    isSameOrBefore(another: Comparable): boolean

    /**
     * Returns whether the Qrono instance is the same or after another.
     * @param another - The other instance to compare.
     * @returns True if the instance is the same or after the other, false otherwise.
     */
    isSameOrAfter(another: Comparable): boolean

    /**
     * Returns whether the Qrono instance is between two other instances.
     * @param a - The first instance to compare.
     * @param b - The second instance to compare.
     * @returns True if the instance is between the two others, false otherwise.
     */
    isBetween(a: Comparable, b: Comparable): boolean

    /**
     * Adds a duration to the Qrono instance.
     * @param value - A millisecond offset to add. A single numeric argument is
     * always milliseconds, not years.
     * @returns A new Qrono instance with the added duration.
     * @example
     * qrono().plus(3600 * 1000)
     */
    plus(milliseconds: number): Qrono

    /**
     * Adds a duration to the Qrono instance.
     * @param year - Years to add.
     * @param month - Months to add.
     * @param day - Days to add.
     * @param hour - Hours to add.
     * @param minute - Minutes to add.
     * @param second - Seconds to add.
     * @param millisecond - Milliseconds to add.
     * @returns A new Qrono instance with the added duration.
     */
    plus(
      year: number,
      month: number,
      day?: number,
      hour?: number,
      minute?: number,
      second?: number,
      millisecond?: number
    ): Qrono

    /**
     * Adds a duration to the Qrono instance.
     * @param value - An object of time fields to add.
     * @returns A new Qrono instance with the added duration.
     */
    plus(value: TimeFields): Qrono

    /**
     * Adds a duration to the Qrono instance.
     * @param value - An array of time fields to add:
     * `[year, month, day, hour, minute, second, millisecond]`.
     * Unlike a single numeric argument, `plus([1])` adds one year.
     * @returns A new Qrono instance with the added duration.
     */
    plus(value: TimeTuple): Qrono

    /**
     * Subtracts a duration from the Qrono instance.
     * @param value - A millisecond offset to subtract. A single numeric argument is
     * always milliseconds, not years.
     * @returns A new Qrono instance with the subtracted duration.
     * @example
     * qrono().minus(3600 * 1000)
     */
    minus(milliseconds: number): Qrono

    /**
     * Subtracts a duration from the Qrono instance.
     * @param year - Years to subtract.
     * @param month - Months to subtract.
     * @param day - Days to subtract.
     * @param hour - Hours to subtract.
     * @param minute - Minutes to subtract.
     * @param second - Seconds to subtract.
     * @param millisecond - Milliseconds to subtract.
     * @returns A new Qrono instance with the subtracted duration.
     */
    minus(
      year: number,
      month: number,
      day?: number,
      hour?: number,
      minute?: number,
      second?: number,
      millisecond?: number
    ): Qrono

    /**
     * Subtracts a duration from the Qrono instance.
     * @param value - An object of time fields to subtract.
     * @returns A new Qrono instance with the subtracted duration.
     */
    minus(value: TimeFields): Qrono

    /**
     * Subtracts a duration from the Qrono instance.
     * @param value - An array of time fields to subtract:
     * `[year, month, day, hour, minute, second, millisecond]`.
     * Unlike a single numeric argument, `minus([1])` subtracts one year.
     * @returns A new Qrono instance with the subtracted duration.
     */
    minus(value: TimeTuple): Qrono
  }

  export interface QronoDate {
    /**
     * Returns the string representation of the QronoDate instance.
     */
    toString(): string

    /**
     * Returns the numeric value of the QronoDate instance.
     */
    valueOf(): number

    /**
     * Returns a copy, optionally applying constructor arguments
     * (date fields, string, day count, or year/month/day fields)
     * on top of this instance.
     */
    clone(): QronoDate
    clone(fields: DateFields): QronoDate
    clone(date: Date | string): QronoDate
    clone(days: number): QronoDate
    clone(year: number, month: number, day?: number): QronoDate
    clone(fields: DateTuple): QronoDate

    /**
     * Returns whether the QronoDate instance is valid.
     */
    valid(): boolean

    /**
     * Returns the object representation of the QronoDate instance.
     */
    toObject(): {
      year: number
      month: number
      day: number
    }

    /**
     * Returns the array representation of the QronoDate instance.
     */
    toArray(): [number, number, number]

    /**
     * Returns the Qrono instance at the start of the day, with the same context.
     */
    toDatetime(): Qrono

    /**
     * Returns the year of the QronoDate instance.
     */
    year(): number

    /**
     * Sets the year of the QronoDate instance.
     * @param value - The year to set.
     * @returns The QronoDate instance.
     */
    year(value: number): QronoDate

    /**
     * Returns the month of the QronoDate instance.
     */
    month(): number

    /**
     * Sets the month of the QronoDate instance.
     * @param value - The month to set.
     * @returns The QronoDate instance.
     */
    month(value: number): QronoDate

    /**
     * Returns the day of the QronoDate instance.
     */
    day(): number

    /**
     * Sets the day of the QronoDate instance.
     * @param value - The day to set.
     * @returns The QronoDate instance.
     */
    day(value: number): QronoDate

    /**
     * Returns the day of the week of the QronoDate instance.
     */
    dayOfWeek(): 1 | 2 | 3 | 4 | 5 | 6 | 7

    /**
     * Returns the day of the year of the QronoDate instance.
     */
    dayOfYear(): number

    /**
     * Returns the week of the year of the QronoDate instance.
     */
    weekOfYear(): number

    /**
     * Returns the year of the week of the QronoDate instance.
     */
    yearOfWeek(): number

    /**
     * Returns whether the QronoDate instance is in a leap year.
     */
    isLeapYear(): boolean

    /**
     * Returns whether the QronoDate instance has daylight saving time in the year.
     */
    hasOffsetChangeInYear(): boolean

    /**
     * Returns whether the QronoDate instance is on a daylight saving time transition day.
     */
    hasOffsetChangeInDay(): boolean

    /**
     * Returns the number of minutes in the day of the QronoDate instance.
     */
    minutesInDay(): number

    /**
     * Returns the number of days in the month of the QronoDate instance.
     */
    daysInMonth(): number

    /**
     * Returns the number of days in the year of the QronoDate instance.
     */
    daysInYear(): number

    /**
     * Returns the number of weeks in the year of the QronoDate instance.
     */
    weeksInYear(): number

    /**
     * Returns a new QronoDate instance representing the start of the year.
     */
    startOfYear(): QronoDate

    /**
     * Returns a new QronoDate instance representing the start of the month.
     */
    startOfMonth(): QronoDate

    /**
     * Returns a new QronoDate instance representing the end of the year.
     */
    endOfYear(): QronoDate

    /**
     * Returns a new QronoDate instance representing the end of the month.
     */
    endOfMonth(): QronoDate

    /**
     * Returns whether the QronoDate instance is the same as another.
     * @param another - The other instance to compare.
     * @returns True if the instances are the same, false otherwise.
     */
    isSame(another: DateComparable): boolean

    /**
     * Returns whether the QronoDate instance is before another.
     * @param another - The other instance to compare.
     * @returns True if the instance is before the other, false otherwise.
     */
    isBefore(another: DateComparable): boolean

    /**
     * Returns whether the QronoDate instance is after another.
     * @param another - The other instance to compare.
     * @returns True if the instance is after the other, false otherwise.
     */
    isAfter(another: DateComparable): boolean

    /**
     * Returns whether the QronoDate instance is the same or before another.
     * @param another - The other instance to compare.
     * @returns True if the instance is the same or before the other, false otherwise.
     */
    isSameOrBefore(another: DateComparable): boolean

    /**
     * Returns whether the QronoDate instance is the same or after another.
     * @param another - The other instance to compare.
     * @returns True if the instance is the same or after the other, false otherwise.
     */
    isSameOrAfter(another: DateComparable): boolean

    /**
     * Returns whether the QronoDate instance is between two other instances.
     * @param a - The first instance to compare.
     * @param b - The second instance to compare.
     * @returns True if the instance is between the two others, false otherwise.
     */
    isBetween(a: DateComparable, b: DateComparable): boolean

    /**
     * Adds a duration to the QronoDate instance.
     * @param days - A day count to add. A single numeric argument is always
     * days, not years.
     * @returns A new QronoDate instance with the added duration.
     */
    plus(days: number): QronoDate

    /**
     * Adds a duration to the QronoDate instance.
     * @param year - Years to add.
     * @param month - Months to add.
     * @param day - Days to add.
     * @returns A new QronoDate instance with the added duration.
     */
    plus(year: number, month: number, day?: number): QronoDate

    /**
     * Adds a duration to the QronoDate instance.
     * @param value - An object of date fields to add.
     * @returns A new QronoDate instance with the added duration.
     */
    plus(value: DateFields): QronoDate

    /**
     * Adds a duration to the QronoDate instance.
     * @param value - An array of date fields to add: `[year, month, day]`.
     * Unlike a single numeric argument, `plus([1])` adds one year.
     * @returns A new QronoDate instance with the added duration.
     */
    plus(value: DateTuple): QronoDate

    /**
     * Subtracts a duration from the QronoDate instance.
     * @param days - A day count to subtract. A single numeric argument is always
     * days, not years.
     * @returns A new QronoDate instance with the subtracted duration.
     */
    minus(days: number): QronoDate

    /**
     * Subtracts a duration from the QronoDate instance.
     * @param year - Years to subtract.
     * @param month - Months to subtract.
     * @param day - Days to subtract.
     * @returns A new QronoDate instance with the subtracted duration.
     */
    minus(year: number, month: number, day?: number): QronoDate

    /**
     * Subtracts a duration from the QronoDate instance.
     * @param value - An object of date fields to subtract.
     * @returns A new QronoDate instance with the subtracted duration.
     */
    minus(value: DateFields): QronoDate

    /**
     * Subtracts a duration from the QronoDate instance.
     * @param value - An array of date fields to subtract: `[year, month, day]`.
     * Unlike a single numeric argument, `minus([1])` subtracts one year.
     * @returns A new QronoDate instance with the subtracted duration.
     */
    minus(value: DateTuple): QronoDate
  }
}
