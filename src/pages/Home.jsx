import SubjectGrid from '../components/library/SubjectGrid.jsx';

export default function Home() {
  return (
    <>
      <h1 className="page-title">Your Library.</h1>
      <p className="page-sub">Everything you keep, in one place.</p>
      <SubjectGrid />
    </>
  );
}
