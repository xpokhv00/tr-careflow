import { useMemo, useState } from 'react'
import {
  AnalyticalTable, BusyIndicator, Button, CheckBox, Dialog, FlexBox, Form, FormGroup, FormItem, Input, Label,
  MessageStrip, ObjectStatus, Option, Select, Tag, Text
} from '@ui5/webcomponents-react'
import '@ui5/webcomponents-icons/dist/add-employee.js'
import { chybaZOdpovedi, useSpravaUzivatelu, useUlozitUzivatele, type UzivatelForm } from '../api/uzivatele'
import type { UzivatelDto, UzivatelRole } from '../api/types'

const ROLE: Record<UzivatelRole, { text: string; barva: string }> = {
  Lekar: { text: 'Lékař', barva: '6' },
  Fyzik: { text: 'Fyzik', barva: '8' },
  Admin: { text: 'Administrátor', barva: '1' },
}

const prazdny = (): UzivatelForm => ({ lastName: '', firstName: '', role: 'Lekar', externalID: '', email: '', aktivni: true })

type Row = Partial<UzivatelDto> & Record<string, any>

/** User administration (Admin role only): create doctors, physicists and administrators, edit and deactivate them. */
export default function UzivatelePage() {
  const { data = [], isLoading, isError } = useSpravaUzivatelu()
  const ulozit = useUlozitUzivatele()

  const [filtrRole, setFiltrRole] = useState<'' | UzivatelRole>('')
  const [neaktivni, setNeaktivni] = useState(false)
  const [upravuje, setUpravuje] = useState<{ id?: number; form: UzivatelForm } | null>(null)

  const radky = useMemo(() => data
    .filter(u => (neaktivni || u.aktivni) && (!filtrRole || u.role === filtrRole))
    .sort((a, b) => a.role.localeCompare(b.role) || a.lastName.localeCompare(b.lastName, 'cs')), [data, neaktivni, filtrRole])

  const columns = useMemo(() => [
    { Header: 'Příjmení a jméno', id: 'jmeno', minWidth: 200, accessor: (u: Row) => `${u.lastName} ${u.firstName}` },
    { Header: 'Role', accessor: 'role', width: 150,
      Cell: ({ value }: any) => <Tag colorScheme={ROLE[value as UzivatelRole]?.barva} hideStateIcon>{ROLE[value as UzivatelRole]?.text ?? value}</Tag> },
    { Header: 'Přihlašovací ID', accessor: 'externalID', width: 160, Cell: ({ value }: any) => <Text>{value ?? '–'}</Text> },
    { Header: 'E-mail', accessor: 'email', minWidth: 220, Cell: ({ value }: any) => <Text>{value ?? '–'}</Text> },
    { Header: 'Stav', accessor: 'aktivni', width: 120,
      Cell: ({ value }: any) => value ? <ObjectStatus state="Positive">Aktivní</ObjectStatus> : <ObjectStatus state="None">Neaktivní</ObjectStatus> },
  ], [])

  const otevrit = (u?: UzivatelDto) => {
    ulozit.reset()
    setUpravuje(u
      ? { id: u.uzivatelID, form: { lastName: u.lastName, firstName: u.firstName, role: u.role, externalID: u.externalID ?? '', email: u.email ?? '', aktivni: u.aktivni } }
      : { form: prazdny() })
  }

  const nastavit = (patch: Partial<UzivatelForm>) =>
    setUpravuje(prev => prev && { ...prev, form: { ...prev.form, ...patch } })

  const uloz = async () => {
    if (!upravuje) return
    const { form } = upravuje
    await ulozit.mutateAsync({
      id: upravuje.id,
      form: { ...form, externalID: form.externalID?.trim() || undefined, email: form.email?.trim() || undefined }
    })
    setUpravuje(null)
  }

  const muzeUlozit = !!upravuje && upravuje.form.lastName.trim() !== '' && upravuje.form.firstName.trim() !== ''
  const chyba = ulozit.isError ? (chybaZOdpovedi(ulozit.error) ?? 'Uložení se nezdařilo') : undefined

  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 16, boxSizing: 'border-box', background: 'var(--sapBackgroundColor)', color: 'var(--sapTextColor)' }}>
      <FlexBox direction="Column" gap="12px">
        <FlexBox justifyContent="SpaceBetween" alignItems="Center" wrap="Wrap" gap="12px">
          <div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>Uživatelé</div>
            <Text style={{ color: 'var(--sapContent_LabelColor)' }}>
              Správa účtů lékařů, fyziků a administrátorů. Účty se nemažou — neaktivní uživatel se nemůže přihlásit,
              ale v historii sérií zůstává.
            </Text>
          </div>
          <Button design="Emphasized" icon="add-employee" onClick={() => otevrit()}>Nový uživatel</Button>
        </FlexBox>

        <FlexBox gap="16px" alignItems="Center" wrap="Wrap">
          <FlexBox alignItems="Center" gap="6px">
            <Label>Role:</Label>
            <Select style={{ width: 180 }} onChange={(e: any) => setFiltrRole((e.detail.selectedOption.dataset.role ?? '') as '' | UzivatelRole)}>
              <Option data-role="" selected={filtrRole === ''}>Všechny</Option>
              {(Object.keys(ROLE) as UzivatelRole[]).map(r => <Option key={r} data-role={r} selected={filtrRole === r}>{ROLE[r].text}</Option>)}
            </Select>
          </FlexBox>
          <CheckBox text="Zobrazit i neaktivní" checked={neaktivni} onChange={(e: any) => setNeaktivni(e.target.checked)} />
        </FlexBox>

        {isLoading && <BusyIndicator active />}
        {isError && <MessageStrip design="Negative" hideCloseButton>Uživatele se nepodařilo načíst</MessageStrip>}
        {!isLoading && !isError && (
          <AnalyticalTable
            data={radky}
            columns={columns}
            sortable
            rowHeight={40}
            visibleRows={Math.max(1, Math.min(radky.length, 18))}
            noDataText="Žádní uživatelé"
            onRowClick={(e: any) => otevrit(e.detail.row.original as UzivatelDto)}
            style={{ cursor: 'pointer' }}
          />
        )}
      </FlexBox>

      <Dialog
        open={upravuje !== null}
        headerText={upravuje?.id ? 'Upravit uživatele' : 'Nový uživatel'}
        onClose={() => setUpravuje(null)}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px', width: '100%' }}>
            <Button onClick={() => setUpravuje(null)}>Zrušit</Button>
            <Button design="Emphasized" disabled={!muzeUlozit || ulozit.isPending} onClick={uloz}>
              {ulozit.isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }
      >
        {upravuje && (
          <Form layout="S1 M1 L1" style={{ padding: 16, minWidth: 380 }}>
            <FormGroup headerText="">
              <FormItem labelContent={<Label required>Příjmení</Label>}>
                <Input value={upravuje.form.lastName} onInput={(e: any) => nastavit({ lastName: e.target.value })} style={{ width: '100%' }} />
              </FormItem>
              <FormItem labelContent={<Label required>Jméno</Label>}>
                <Input value={upravuje.form.firstName} onInput={(e: any) => nastavit({ firstName: e.target.value })} style={{ width: '100%' }} />
              </FormItem>
              <FormItem labelContent={<Label required>Role</Label>}>
                <Select style={{ width: '100%' }} onChange={(e: any) => nastavit({ role: e.detail.selectedOption.dataset.role as UzivatelRole })}>
                  {(Object.keys(ROLE) as UzivatelRole[]).map(r => (
                    <Option key={r} data-role={r} selected={upravuje.form.role === r}>{ROLE[r].text}</Option>
                  ))}
                </Select>
              </FormItem>
              <FormItem labelContent={<Label>Přihlašovací ID</Label>}>
                <Input value={upravuje.form.externalID} placeholder="např. novak.jan (nepovinné, jedinečné)"
                  onInput={(e: any) => nastavit({ externalID: e.target.value })} style={{ width: '100%' }} />
              </FormItem>
              <FormItem labelContent={<Label>E-mail</Label>}>
                <Input type="Email" value={upravuje.form.email} placeholder="pro e-mailová upozornění"
                  onInput={(e: any) => nastavit({ email: e.target.value })} style={{ width: '100%' }} />
              </FormItem>
              <FormItem labelContent={<Label>Stav</Label>}>
                <CheckBox text="Aktivní (může se přihlásit)" checked={upravuje.form.aktivni}
                  onChange={(e: any) => nastavit({ aktivni: e.target.checked })} />
              </FormItem>
            </FormGroup>
            {chyba && <MessageStrip design="Negative" hideCloseButton style={{ marginTop: 8 }}>{chyba}</MessageStrip>}
          </Form>
        )}
      </Dialog>
    </div>
  )
}
