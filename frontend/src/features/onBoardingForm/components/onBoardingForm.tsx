import { type FormEvent } from 'react';
import { useOnboarding } from './context';
import { GRADES, SUBJECTS } from './data';
import { Button } from './button';
import { TextField } from './ui/textField';
import { RadioGrid } from './ui/radioGrid';
import { CheckboxGrid } from './ui/checkBoxGrid';
import { RangeField } from './ui/rangeField';

export function OnboardingForm() {
  const {
    fullName,
    grade,
    subjects,
    studyGoal,
    setFullName,
    setGrade,
    toggleSubject,
    setStudyGoal,
  } = useOnboarding();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    console.log({ fullName, grade, subjects, studyGoal });
  };

  return (
    <div className="w-full max-w-160 bg-glass-heavy backdrop-blur-xl rounded-xl shadow-float p-6 md:p-10 border border-border transition-all">
      <header className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
          Start Your Mastery Journey
        </h1>
        <p className="text-muted font-medium">
          Join 50,000+ scholars unlocking their potential with AI.
        </p>
      </header>

      <form className="space-y-7" onSubmit={handleSubmit}>
        <TextField
          id="fullName"
          label="Full Name"
          icon="person"
          value={fullName}
          onChange={setFullName}
          autoComplete="name"
          placeholder="Alex Thompson"
        />

        <RadioGrid
          name="grade"
          label="Grade Level"
          options={GRADES}
          value={grade}
          onChange={setGrade}
        />

        <CheckboxGrid
          label="Select Your Subjects"
          options={SUBJECTS}
          selected={subjects}
          onToggle={toggleSubject}
        />

        <RangeField
          id="studyGoal"
          label="Daily Study Goal"
          value={studyGoal}
          min={15}
          max={120}
          step={15}
          onChange={setStudyGoal}
          unit="m / day"
        />

        <div className="pt-2">
          <Button type="submit" className="w-full">
            Create Account
            <span className="material-symbols-outlined">arrow_forward</span>
          </Button>
          <p className="text-[10px] text-center text-faint mt-6 font-medium leading-relaxed px-4">
            By signing up, you agree to our{' '}
            <a className="underline hover:text-primary transition-colors" href="#">Terms</a>{' '}
            and{' '}
            <a className="underline hover:text-primary transition-colors" href="#">Privacy Policy</a>.
            ScholarAI uses AI to personalize your study path.
          </p>
        </div>
      </form>
    </div>
  );
}