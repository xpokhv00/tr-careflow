import type { UzivatelDto } from '../api/types'
import FilterComboBox from './FilterComboBox'

interface UserFilterProps {
  label: string
  users: UzivatelDto[]
  value: string
  onChange: (value: string) => void
}

export default function UserFilter({ label, users, value, onChange }: UserFilterProps) {
  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>{label}</div>
      <FilterComboBox
        label={label}
        allLabel="— všichni —"
        options={users.map(user => ({ value: String(user.uzivatelID), text: user.fullName }))}
        value={value}
        onChange={onChange}
      />
    </div>
  )
}
