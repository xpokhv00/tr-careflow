import { Button } from '@ui5/webcomponents-react/Button';
import { Card } from '@ui5/webcomponents-react/Card';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import { useState } from 'react';
import type { DevUser } from '../../../../api/auth';
import { useAuthTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { localizeUzivatelWithRole } from '../../../../shared/utils/localizeUzivatel';
import { SPACE } from '../../../../shared/utils/space';
import styles from './LoginPage.module.css';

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

  return (
    <FlexBox
      className={styles.page}
      direction="Column"
      alignItems="Center"
      justifyContent="Center"
    >
      <Card className={styles.card} accessibleName={t('LoginTitle')}>
        <FlexBox className={styles.form} direction="Column" gap={SPACE.small}>
          <Title className={styles.centered} level="H1" size="H3">
            {t('AppName')}
          </Title>
          <Text className={styles.centered}>{t('LoginTitle')}</Text>
          {hasUsersError && (
            <ErrorNotification title={t('LoginUsersLoadFailed')} />
          )}
          {hasLoginError && <ErrorNotification title={t('LoginFailed')} />}
          <FlexBox direction="Column">
            <Label for={USER_SELECT_ID} required>
              {t('LoginUser')}
            </Label>
            <Select
              id={USER_SELECT_ID}
              className={styles.select}
              value={selectedUserId === undefined ? '' : String(selectedUserId)}
              disabled={users.length === 0}
              onChange={({ detail }) =>
                setChosenUserId(Number(detail.selectedOption.value))
              }
            >
              {users.map((user) => (
                <Option key={user.uzivatelID} value={String(user.uzivatelID)}>
                  {localizeUzivatelWithRole(user)}
                </Option>
              ))}
            </Select>
          </FlexBox>
          <Button
            design="Emphasized"
            disabled={selectedUserId === undefined || isSubmitting}
            onClick={() => {
              if (selectedUserId !== undefined) {
                onSubmit(selectedUserId);
              }
            }}
          >
            {isSubmitting ? t('LoginSubmitting') : t('LoginSubmit')}
          </Button>
        </FlexBox>
      </Card>
    </FlexBox>
  );
};
