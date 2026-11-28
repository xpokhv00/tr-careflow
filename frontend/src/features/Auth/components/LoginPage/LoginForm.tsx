import {
  Button,
  Column,
  Form,
  Grid,
  Heading,
  InlineLoading,
  Select,
  SelectItem,
  Stack,
  Tile,
} from '@carbon/react';
import { useState } from 'react';
import type { DevUser } from '../../../../api/auth';
import { useAuthTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { localizeUzivatelWithRole } from '../../../../shared/utils/localizeUzivatel';
import styles from './LoginPage.module.scss';

const USER_SELECT_ID = 'login-user';

type LoginFormProps = {
  users: Array<DevUser>;
  hasUsersError: boolean;
  hasLoginError: boolean;
  isSubmitting: boolean;
  onSubmit: (uzivatelId: number) => void;
};

export const LoginForm: React.FC<LoginFormProps> = ({
  users,
  hasUsersError,
  hasLoginError,
  isSubmitting,
  onSubmit,
}) => {
  const { t } = useAuthTranslation();
  const [chosenUserId, setChosenUserId] = useState<number>();
  const selectedUserId = chosenUserId ?? users[0]?.uzivatelID;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (selectedUserId !== undefined) {
      onSubmit(selectedUserId);
    }
  };

  return (
    <Grid className={styles.page}>
      <Column sm={4} md={{ span: 4, offset: 2 }} lg={{ span: 6, offset: 5 }}>
        <Tile>
          <Form aria-label={t('LoginTitle')} onSubmit={handleSubmit}>
            <Stack gap={6}>
              <Heading>{t('AppName')}</Heading>
              <p>{t('LoginTitle')}</p>
              {hasUsersError && (
                <ErrorNotification title={t('LoginUsersLoadFailed')} />
              )}
              {hasLoginError && <ErrorNotification title={t('LoginFailed')} />}
              <Select
                id={USER_SELECT_ID}
                labelText={t('LoginUser')}
                value={selectedUserId ?? ''}
                disabled={users.length === 0}
                onChange={(event) =>
                  setChosenUserId(Number(event.target.value))
                }
              >
                {users.map((user) => (
                  <SelectItem
                    key={user.uzivatelID}
                    value={user.uzivatelID}
                    text={localizeUzivatelWithRole(user)}
                  />
                ))}
              </Select>
              {isSubmitting ? (
                <InlineLoading description={t('LoginSubmitting')} />
              ) : (
                <Button type="submit" disabled={selectedUserId === undefined}>
                  {t('LoginSubmit')}
                </Button>
              )}
            </Stack>
          </Form>
        </Tile>
      </Column>
    </Grid>
  );
};
