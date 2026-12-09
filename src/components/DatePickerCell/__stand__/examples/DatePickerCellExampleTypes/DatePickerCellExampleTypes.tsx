import { Example } from '@consta/stand';
import { DatePickerPropValue } from '@consta/uikit/DatePicker';
import React, { useState } from 'react';

import { DatePickerCell } from '##/components/DatePickerCell';
import { Table, TableColumn, TableRenderCell } from '##/components/Table';

type DateRange = DatePickerPropValue<'date-range'>;

type Row = {
  date: Date | null;
  dateTime: Date | null;
  dateRange: DateRange;
  dateTimeRange: DateRange;
  time: Date | null;
  year: Date | null;
  yearRange: DateRange;
  month: Date | null;
  monthRange: DateRange;
};

const rows: Row[] = [
  {
    date: new Date(2020, 0, 15),
    dateTime: new Date(2020, 0, 15, 12, 30, 0),
    dateRange: [new Date(2020, 0, 1), new Date(2020, 0, 10)],
    dateTimeRange: [
      new Date(2020, 0, 1, 10, 0, 0),
      new Date(2020, 0, 10, 18, 30, 0),
    ],
    time: new Date(2020, 0, 1, 12, 30, 0),
    year: new Date(2020, 0, 1),
    yearRange: [new Date(2018, 0, 1), new Date(2020, 0, 1)],
    month: new Date(2020, 0, 1),
    monthRange: [new Date(2020, 0, 1), new Date(2020, 5, 1)],
  },
];

const CellTypeDate: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<Date | null>(row.row.date);

  return (
    <DatePickerCell
      type="date"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeDateTime: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<Date | null>(row.row.dateTime);

  return (
    <DatePickerCell
      type="date-time"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeDateRange: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<DateRange>(row.row.dateRange);

  return (
    <DatePickerCell
      type="date-range"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeDateTimeRange: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<DateRange>(row.row.dateTimeRange);

  return (
    <DatePickerCell
      type="date-time-range"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeTime: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<Date | null>(row.row.time);

  return (
    <DatePickerCell
      type="time"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeYear: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<Date | null>(row.row.year);

  return (
    <DatePickerCell
      type="year"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeYearRange: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<DateRange>(row.row.yearRange);

  return (
    <DatePickerCell
      type="year-range"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeMonth: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<Date | null>(row.row.month);

  return (
    <DatePickerCell
      type="month"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const CellTypeMonthRange: TableRenderCell<Row> = (row) => {
  const [value, setValue] = useState<DateRange>(row.row.monthRange);

  return (
    <DatePickerCell
      type="month-range"
      value={value}
      onChange={setValue}
      size="m"
      withClearButton
    />
  );
};

const columns: TableColumn<Row>[] = [
  {
    title: 'Дата',
    accessor: 'date',
    renderCell: CellTypeDate,
    minWidth: 200,
  },
  {
    title: 'Дата и время',
    accessor: 'dateTime',
    renderCell: CellTypeDateTime,
    minWidth: 240,
  },
  {
    title: 'Диапазон дат',
    accessor: 'dateRange',
    renderCell: CellTypeDateRange,
    minWidth: 300,
  },
  {
    title: 'Диапазон даты и времени',
    accessor: 'dateTimeRange',
    renderCell: CellTypeDateTimeRange,
    minWidth: 420,
  },
  {
    title: 'Время',
    accessor: 'time',
    renderCell: CellTypeTime,
    minWidth: 200,
  },
  {
    title: 'Год',
    accessor: 'year',
    renderCell: CellTypeYear,
    minWidth: 200,
  },
  {
    title: 'Диапазон лет',
    accessor: 'yearRange',
    renderCell: CellTypeYearRange,
    minWidth: 300,
  },
  {
    title: 'Месяц',
    accessor: 'month',
    renderCell: CellTypeMonth,
    minWidth: 200,
  },
  {
    title: 'Диапазон месяцев',
    accessor: 'monthRange',
    renderCell: CellTypeMonthRange,
    minWidth: 300,
  },
];

export const DatePickerCellExampleTypes = () => (
  <Example col={1}>
    <Table rows={rows} columns={columns} virtualScroll />
  </Example>
);
