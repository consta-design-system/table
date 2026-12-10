import { knobBoolean, knobNumber, knobSelect, knobText } from '@consta/stand';
import { reatomFactoryComponent } from '@consta/uikit/__internal__/src/utils/state/reatomFactoryComponent';
import { DatePickerPropType } from '@consta/uikit/DatePicker';
import { action, atom, computed } from '@reatom/core';
import React from 'react';

import { Table, TableColumn, TableRenderCell } from '##/components/Table';

import { DatePickerCell } from '..';

type Row = { date: Date | null };

const rows: Row[] = [{ date: new Date() }];

const isRange = (
  type: DatePickerPropType,
): type is 'date-range' | 'date-time-range' | 'year-range' | 'month-range' =>
  ['date-range', 'date-time-range', 'year-range', 'month-range'].includes(type);

const RenderCell: TableRenderCell<Row> = reatomFactoryComponent((row) => {
  const singleValue = atom(row.row.date);
  const rangeValue = atom<[Date | null, Date | null]>([
    row.row.date,
    row.row.date,
  ]);
  const size = knobSelect('size', ['m', 's'], 'm');
  const type = knobSelect(
    'type',
    [
      'date',
      'date-range',
      'date-time',
      'date-time-range',
      'time',
      'year',
      'year-range',
      'month',
      'month-range',
    ],
    'date',
  );
  const disabled = knobBoolean('disabled', false);
  const readonly = knobBoolean('readonly', false);
  const withClearButton = knobBoolean('withClearButton', true);
  const status = knobSelect('status', ['alert', 'warning']);
  const indicator = knobSelect('indicator', ['alert', 'warning']);
  const level = knobNumber('level', 0);
  const lineClamp = knobNumber('lineClamp', 0);
  const placeholder = knobText('placeholder', 'Выберите дату');
  const value = computed(() =>
    isRange(type() || 'date') ? rangeValue() : singleValue(),
  );
  const setValue = action((value: Date | null) => {
    if (isRange(type() || 'date')) {
      rangeValue.set(value as unknown as [Date | null, Date | null]);
    } else {
      singleValue.set(value);
    }
  });

  return () => (
    <DatePickerCell
      value={value() as Date | null}
      onChange={setValue as (value: Date | null) => void}
      size={size()}
      type={type() as 'date'}
      disabled={disabled()}
      readonly={readonly()}
      withClearButton={withClearButton()}
      status={status()}
      indicator={indicator()}
      level={level()}
      lineClamp={lineClamp()}
      placeholder={placeholder()}
    />
  );
});

const Variants = () => {
  const columns: TableColumn<Row>[] = [
    {
      title: 'Дата',
      accessor: 'date',
      renderCell: RenderCell,
      width: 300,
      minWidth: 300,
    },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: 200,
        padding: 'var(--space-m)',
      }}
    >
      <Table style={{ width: '100%' }} rows={rows} columns={columns} />
    </div>
  );
};

export default Variants;
