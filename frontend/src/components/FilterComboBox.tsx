import { ComboBox, ComboBoxItem } from '@ui5/webcomponents-react'

interface FilterComboBoxProps<T extends string> {
  label: string
  options: readonly { value: T; text: string }[]
  value: T | ''
  onChange: (value: T | '') => void
  allLabel?: string
  width?: number
}

export default function FilterComboBox<T extends string>({
  label, options, value, onChange, allLabel = 'Vše', width = 140
}: FilterComboBoxProps<T>) {
  const selectedText = options.find(option => option.value === value)?.text ?? ''

  return (
    <ComboBox
      accessibleName={label}
      placeholder={allLabel}
      filter="Contains"
      noTypeahead
      showClearIcon
      value={selectedText}
      selectedValue={value}
      style={{ width }}
      onChange={({ target }) => {
        if (target.value === '' || target.value === allLabel) {
          target.value = ''
          onChange('')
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
        onChange(option.value)
      }}
    >
      <ComboBoxItem text={allLabel} value="" />
      {options.map(option => (
        <ComboBoxItem key={option.value} value={option.value} text={option.text} />
      ))}
    </ComboBox>
  )
}
