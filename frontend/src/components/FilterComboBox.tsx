import { ComboBox, ComboBoxItem } from '@ui5/webcomponents-react'

interface FilterComboBoxProps<T extends string> {
  label: string
  options: readonly { value: T; text: string }[]
  value: T | ''
  onChange: (value: T | '') => void
  emptyLabel?: string
  width?: number | string
  disabled?: boolean
  required?: boolean
}

export default function FilterComboBox<T extends string>({
  label, options, value, onChange, emptyLabel = 'Vše', width = 140, disabled, required
}: FilterComboBoxProps<T>) {
  const selectedText = options.find(option => option.value === value)?.text ?? ''

  return (
    <ComboBox
      accessibleName={label}
      placeholder={emptyLabel}
      disabled={disabled}
      required={required}
      filter="Contains"
      noTypeahead
      showClearIcon
      value={selectedText}
      selectedValue={value}
      style={{ width }}
      onInput={({ target }) => {
        if (value && target.value === '') onChange('')
      }}
      onChange={({ target }) => {
        if (target.value === '' || target.value === emptyLabel) {
          target.value = ''
          if (value) onChange('')
          return
        }

        const option = options.find(option => option.value === target.selectedValue
          && option.text.toLowerCase() === target.value.toLowerCase())

        // Keep the previous selection if the search is left without a match.
        if (!option) {
          target.value = selectedText
          target.selectedValue = value
          return
        }

        target.value = option.text
        if (option.value !== value) onChange(option.value)
      }}
    >
      <ComboBoxItem text={emptyLabel} value="" />
      {options.map(option => (
        <ComboBoxItem key={option.value} value={option.value} text={option.text} />
      ))}
    </ComboBox>
  )
}
