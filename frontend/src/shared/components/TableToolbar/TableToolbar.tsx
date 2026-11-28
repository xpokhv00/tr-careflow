import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Title } from '@ui5/webcomponents-react/Title';
import { SPACE } from '../../utils/space';
import styles from './TableToolbar.module.css';

type TableToolbarProps = React.PropsWithChildren<{
  title: string;
}>;

export const TableToolbar: React.FC<TableToolbarProps> = ({
  title,
  children,
}) => (
  <FlexBox
    className={styles.toolbar}
    justifyContent="SpaceBetween"
    alignItems="Center"
    wrap="Wrap"
    gap={SPACE.tiny}
  >
    <Title level="H2" size="H5">
      {title}
    </Title>
    {children !== undefined && (
      <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.tiny}>
        {children}
      </FlexBox>
    )}
  </FlexBox>
);
