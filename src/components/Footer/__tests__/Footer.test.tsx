import { render, screen } from '@testing-library/react';
import Footer from '../Footer';
import { UserContextProvider } from '../../UserContext';

// Mock child components that are not relevant to Footer tests
vi.mock('../../LanguageSelector/LanguageSelector', () => ({
  default: () => <div data-testid="language-selector">LanguageSelector</div>,
}));

vi.mock('../../YearSelector/YearSelector', () => ({
  default: () => <div data-testid="year-selector">YearSelector</div>,
}));

vi.mock('../../Icons/GitHubIcon', () => ({
  default: ({ className }: any) => <svg data-testid="github-icon" className={className} />,
}));

function renderFooter() {
  return render(
    <UserContextProvider>
      <Footer />
    </UserContextProvider>,
  );
}

describe('Footer', () => {
  it('renders Made by Chena', () => {
    renderFooter();
    expect(screen.getByText('Made by Chena')).toBeInTheDocument();
  });

  it('renders GitHub link', () => {
    renderFooter();
    const githubLink = screen.getByLabelText('GitHub Profile');
    expect(githubLink).toBeInTheDocument();
    expect(githubLink).toHaveAttribute('href', 'https://github.com/Chena2003');
  });

  it('renders Years, Timezones, Super 1000 and Guide links', () => {
    renderFooter();
    expect(screen.getByText('years.title')).toHaveAttribute('href', '/years');
    expect(screen.getByText('timezones.title')).toHaveAttribute('href', '/timezones');
    expect(screen.getByText('footer.super1000')).toHaveAttribute('href', '/series/super-1000');
    expect(screen.getByText('footer.guide')).toHaveAttribute('href', '/guide');
  });
});
