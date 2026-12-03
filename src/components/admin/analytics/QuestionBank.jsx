import { Link } from 'react-router-dom'
import { Bar } from 'react-chartjs-2'
import { COLORS, GRADE_COLORS, barOptions, barSet, rowsHeight } from './charts'
import { ChartCard, Donut, Tile } from './parts'

const TOP = 10

// Students and questions as they are now. The date filter does not apply to these.
export default function QuestionBank({ report }) {
  const { totalStudents, grades, questions, subjects } = report
  const usable = (s) => s.questions.approved + s.questions.pending
  const stocked = subjects
    .filter((s) => usable(s) + s.questions.rejected > 0)
    .sort((a, b) => usable(b) - usable(a) || a.name.localeCompare(b.name))
  const charted = stocked.filter((s) => usable(s) > 0).slice(0, TOP)
  const realSubjects = subjects.filter((s) => s.id !== 'unknown')
  const withoutQuestions = realSubjects.filter((s) => !s.questions.approved).length
  const levels = questions.byDifficulty

  return (
    <>
      <div className="stat-tiles an-tiles">
        <Tile tone="lavender" label="Total students" value={totalStudents}>Registered student accounts</Tile>
        <Tile tone="cream" label="Total questions" value={questions.total}>Approved, pending and rejected</Tile>
        <Tile tone="mint" label="Approved questions" value={questions.approved}>Used in student quizzes</Tile>
        <Tile tone="blush" label="Pending questions" value={questions.pending}>
          {questions.pending ? <Link to="/admin/ai-questions">Review them</Link> : 'Nothing waiting for review'}
        </Tile>
      </div>

      <div className="an-grid">
        <ChartCard
          title="Students by grade"
          note="Grade as written in each student's profile."
          empty={totalStudents ? '' : 'No students have registered yet.'}
        >
          <Donut unit="students" items={grades.map((g) => ({ label: g.grade, value: g.students, color: GRADE_COLORS[g.grade] }))} />
        </ChartCard>

        <ChartCard
          title="Question status"
          note="All questions in the question bank."
          empty={questions.total ? '' : 'There are no questions yet.'}
          footnote={`Approved questions by difficulty: easy ${levels.easy}, medium ${levels.medium}, hard ${levels.hard}${levels.notSet ? `, not set ${levels.notSet}` : ''}. Calculation questions that the app creates during a quiz (some Maths and Science sub-topics) are not saved, so they are not counted.`}
        >
          <Donut
            unit="questions"
            items={[
              { label: 'Approved', value: questions.approved, color: COLORS.teal },
              { label: 'Pending', value: questions.pending, color: COLORS.amber },
              { label: 'Rejected', value: questions.rejected, color: COLORS.gray },
            ]}
          />
        </ChartCard>

        <ChartCard
          wide
          title="Questions by subject"
          note={stocked.length > TOP ? `The ${TOP} subjects with the most questions. The table lists them all.` : 'Subjects that have questions.'}
          empty={charted.length ? '' : 'No subject has questions yet.'}
          footnote={`${withoutQuestions} of ${realSubjects.length} subjects have no approved questions yet.`}
          table={{
            columns: [{ label: 'Subject' }, { label: 'Approved', number: true }, { label: 'Pending', number: true }, { label: 'Rejected', number: true }],
            rows: stocked.map((s) => [s.name, s.questions.approved, s.questions.pending, s.questions.rejected]),
          }}
        >
          <div className="an-plot" style={{ height: rowsHeight(charted.length) }}>
            <Bar
              aria-label="Approved and pending questions for each subject"
              data={{
                labels: charted.map((s) => s.name),
                datasets: [
                  barSet('Approved', charted.map((s) => s.questions.approved), COLORS.teal, {
                    borderColor: '#fff',
                    borderWidth: { right: 2 },
                    borderRadius: (context) => (charted[context.dataIndex]?.questions.pending ? 0 : 4),
                  }),
                  barSet('Pending', charted.map((s) => s.questions.pending), COLORS.amber),
                ],
              }}
              options={barOptions({ sideways: true, legend: true, stacked: true })}
            />
          </div>
        </ChartCard>
      </div>
    </>
  )
}
