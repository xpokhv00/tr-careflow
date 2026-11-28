import { DynamicPage } from '@ui5/webcomponents-react/DynamicPage';
import { DynamicPageTitle } from '@ui5/webcomponents-react/DynamicPageTitle';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import styles from './PageLayout.module.css';

type PageLayoutProps = React.PropsWithChildren<{
  title: string;
  subtitle?: string;
  actions?: React.ReactElement;
  isPadded?: boolean;
}>;

export const PageLayout: React.FC<PageLayoutProps> = ({
  title,
  subtitle,
  actions,
  isPadded,
  children,
}) => (
  <DynamicPage
    titleArea={
      <DynamicPageTitle
        heading={
          <Title level="H1" size="H4">
            {title}
          </Title>
        }
        subheading={
          subtitle === undefined ? undefined : <Text>{subtitle}</Text>
        }
        actionsBar={actions}
      />
    }
  >
    {isPadded ? (
      <div className={styles.page}>
        <div className={styles.content}>{children}</div>
      </div>
    ) : (
      children
    )}
  </DynamicPage>
);
