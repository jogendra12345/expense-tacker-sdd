import { signUpAction } from "./actions";
import { SignUpForm } from "./sign-up-form";

export default function SignUpPage() {
  return (
    <main className="book">
      <section className="cover">
        <p className="cover-title" aria-hidden="true">
          Family Expense Tracker
        </p>
        <p className="cover-line">One shared hisaab for the whole family.</p>
      </section>
      <section className="page">
        <div className="page-inner">
          <h1 className="page-title">Sign up</h1>
          <p className="lede">Create your own login. Signing up without an invite starts a new family.</p>
          <SignUpForm action={signUpAction} />
        </div>
      </section>
    </main>
  );
}
