import './DatePickerCell.css';

import { setRefs } from '@consta/uikit/__internal__/src/utils/setRef';
import {
  clickOutsideEffect,
  factoryComponent,
  keysEffect,
} from '@consta/uikit/__internal__/src/utils/state';
import {
  DatePicker,
  DatePickerProps,
  DatePickerPropType,
  DatePickerPropValue,
} from '@consta/uikit/DatePicker';
import { animateTimeout } from '@consta/uikit/MixPopoverAnimate';
import {
  action,
  atom,
  computed,
  effect,
  reatomBoolean,
  sleep,
  wrap,
} from '@reatom/core';
import { format } from 'date-fns';
import React from 'react';

import { DataCell } from '##/components/DataCell';
import { cn } from '##/utils/bem';

export const cnDatePickerCell = cn('DatePickerCell');

// DatePicker — generic-компонент, тип которого зависит от `type`. Внутри ячейки
// пропсы собираются как объединение всех типов, поэтому приводим компонент
// к единой сигнатуре, а публичный тип задаётся через `DatePickerCellComponent`.
const DatePickerField =
  DatePicker as unknown as React.ComponentType<DatePickerProps>;

/**
 * Формат по умолчанию для каждого типа DatePicker.
 * Совпадает с форматом, который DatePicker использует в режиме редактирования.
 */
const datePickerCellFormatByType: Record<DatePickerPropType, string> = {
  'date': 'dd.MM.yyyy',
  'date-range': 'dd.MM.yyyy',
  'date-time': 'dd.MM.yyyy HH:mm:ss',
  'date-time-range': 'dd.MM.yyyy HH:mm:ss',
  'time': 'HH:mm:ss',
  'year': 'yyyy',
  'year-range': 'yyyy',
  'month': 'MM.yyyy',
  'month-range': 'MM.yyyy',
};

const datePickerCellFormatDefault = 'dd.MM.yyyy';

export type DatePickerCellProps<TYPE extends DatePickerPropType> = Omit<
  DatePickerProps<TYPE>,
  | 'view'
  | 'size'
  | 'form'
  | 'status'
  | 'dropdownOpen'
  | 'onDropdownOpen'
  | 'multiplicitySeconds'
  | 'multiplicityMinutes'
  | 'multiplicityHours'
> & {
  size?: 's' | 'm';
  lineClamp?: number;
  readModeRender?: (value?: DatePickerPropValue<TYPE>) => React.ReactNode;
  level?: number;
  truncate?: boolean;
  status?: 'alert' | 'warning';
  indicator?: 'alert' | 'warning';
  readonly?: boolean;
};

type SplitProps = DatePickerCellProps<'date'> &
  DatePickerCellProps<'date-range'> &
  DatePickerCellProps<'date-time'> &
  DatePickerCellProps<'date-time-range'> &
  DatePickerCellProps<'time'> &
  DatePickerCellProps<'year'> &
  DatePickerCellProps<'year-range'> &
  DatePickerCellProps<'month'> &
  DatePickerCellProps<'month-range'>;

const formatDate = (date: Date, dateFormat: string): string => {
  try {
    return format(date, dateFormat);
  } catch {
    return format(date, datePickerCellFormatDefault);
  }
};

const readModeRenderDefault = (
  value?: DatePickerPropValue<DatePickerPropType>,
  dateFormat: string = datePickerCellFormatDefault,
): React.ReactNode => {
  if (!value) {
    return null;
  }

  if (Array.isArray(value)) {
    return (value as Array<Date | null>)
      .filter((date): date is Date => Boolean(date))
      .map((date) => formatDate(date, dateFormat))
      .join(' — ');
  }

  return formatDate(value, dateFormat);
};

const isRange = (
  type: DatePickerPropType,
): type is 'date-range' | 'date-time-range' | 'year-range' | 'month-range' =>
  ['date-range', 'date-time-range', 'year-range', 'month-range'].includes(type);

export type DatePickerCellComponent = <
  TYPE extends DatePickerPropType = 'date',
>(
  props: DatePickerCellProps<TYPE>,
) => React.ReactNode | null;

export const DatePickerCell = factoryComponent((_: SplitProps, propsAtom) => {
  const rootElAtom = atom<HTMLDivElement | null>(null);
  const inputElAtom = atom<HTMLInputElement | null>(null);
  const dropdownElAtom = atom<HTMLDivElement | null>(null);
  const dropdownOpenAtom = reatomBoolean(false);

  const inputRef = action((el: HTMLInputElement | null) =>
    setRefs(
      [
        inputElAtom.set,
        Array.isArray(propsAtom().inputRef)
          ? propsAtom().inputRef?.[0]
          : propsAtom().inputRef,
      ],
      el,
    ),
  );

  const rootRef = action((el: HTMLDivElement | null) =>
    setRefs([rootElAtom.set, propsAtom().ref], el),
  );

  const dropdownRef = action((el: HTMLDivElement | null) =>
    setRefs([dropdownElAtom.set, propsAtom().dropdownRef], el),
  );

  const editModeAtom = reatomBoolean(false).extend((target) => ({
    setFalseDelayed: async () => {
      if (dropdownOpenAtom()) {
        await wrap(sleep(animateTimeout));
      }

      target.set(false);
    },
  }));

  clickOutsideEffect({
    isActiveAtom: editModeAtom,
    // Календарь DatePicker рендерится в портале, поэтому его корень тоже
    // нужно игнорировать, иначе клик по календарю закроет режим редактирования.
    ignoreClicksElementsAtom: computed(() => [rootElAtom(), dropdownElAtom()]),
    handler: wrap(editModeAtom.setFalseDelayed),
  });

  keysEffect({
    isActiveAtom: editModeAtom,
    elAtom: rootElAtom,
    keysAtom: computed(() => ({
      Escape: wrap(editModeAtom.setFalseDelayed),
    })),
  });

  effect(() => editModeAtom() && inputElAtom()?.focus());

  effect(async () => {
    if (editModeAtom()) {
      await wrap(sleep(1));
      dropdownOpenAtom.setTrue();
    } else {
      dropdownOpenAtom.setFalse();
    }
  });

  return (props) => {
    const {
      className,
      size = 'm',
      lineClamp,
      type = 'date',
      value,
      readModeRender,
      level,
      truncate,
      onChange,
      id,
      name,
      disabled,
      onFocus,
      onBlur,
      placeholder,
      leftSide,
      rightSide,
      readOnly,
      tabIndex,
      ariaLabel,
      iconSize,
      inputRef: inputRefProp,
      format: formatProp,
      separator,
      dropdownForm,
      dropdownClassName,
      dropdownRef: dropdownRefProp,
      renderAdditionalControls,
      events,
      dateTimeView,
      locale,
      onError,
      disableDates,
      minDate,
      maxDate,
      status,
      indicator,
      readonly,
      required,
      autoFocus,
      label,
      labelIcon,
      caption,
      labelPosition,
      onChangeCurrentVisibleDate,
      currentVisibleDate,
      timeOptions,
      isMobile,
      withClearButton,
      ignoreOutsideClicksRefs,
      dropdownViewportRef,
      dropdownContainer,
      ...restProps
    } = props;

    const datePickerProps = {
      className: cnDatePickerCell('Field'),
      view: 'clear',
      onDoubleClick: editModeAtom.setTrue,
      type,
      value,
      onChange,
      id,
      name,
      disabled,
      onFocus,
      onBlur,
      placeholder,
      leftSide,
      rightSide,
      readOnly,
      tabIndex,
      ariaLabel,
      iconSize,
      format: formatProp,
      separator,
      dropdownForm,
      dropdownRef: wrap(dropdownRef),
      renderAdditionalControls,
      events,
      dateTimeView,
      locale,
      onError,
      disableDates,
      minDate,
      maxDate,
      required,
      autoFocus,
      label,
      labelIcon,
      caption,
      labelPosition,
      onChangeCurrentVisibleDate,
      currentVisibleDate,
      timeOptions,
      // DatePicker пробрасывает isMobile в DOM как атрибут, поэтому передаём
      // его только если значение действительно задано.
      ...(isMobile === undefined ? {} : { isMobile }),
      withClearButton,
      ignoreOutsideClicksRefs,
      dropdownViewportRef,
      dropdownContainer,
      size,
    } as const;

    const editMode = editModeAtom();

    const resolvedFormat = formatProp ?? datePickerCellFormatByType[type];

    const readModeContent = readModeRender
      ? readModeRender(value)
      : readModeRenderDefault(value, resolvedFormat);

    return (
      <DataCell
        {...restProps}
        className={cnDatePickerCell({ size }, [className])}
        ref={wrap(rootRef)}
        onDoubleClick={readonly ? undefined : editModeAtom.setTrue}
        size={size}
        lineClamp={lineClamp}
        indicator={!editMode ? indicator : undefined}
        level={level}
        truncate={truncate}
        data-cell-edit-mode={editMode}
        data-cell-status={editMode ? status : undefined}
      >
        {editMode ? (
          <DatePickerField
            {...datePickerProps}
            dropdownOpen={dropdownOpenAtom()}
            onDropdownOpen={wrap(dropdownOpenAtom.set)}
            dropdownClassName={cnDatePickerCell('Dropdown', [
              dropdownClassName,
            ])}
            inputRef={
              (isRange(type)
                ? [wrap(inputRef)]
                : wrap(inputRef)) as React.Ref<HTMLInputElement>
            }
          />
        ) : (
          readModeContent
        )}
      </DataCell>
    );
  };
}) as DatePickerCellComponent;
