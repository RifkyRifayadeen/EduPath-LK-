import { Bar, Line } from 'react-chartjs-2'
import { bucketLabel, bucketTitle, toDay } from './dates'
import {
  COLORS, GRADE_COLORS, SIDE_BY_SIDE, SIDE_BY_SIDE_FLAT,
  barOptions, barSet, barValues, crosshair, lineSet, rowsHeight, share, timeOptions,
} from './charts'
import { Change, ChartCard, DataTable, Tile } from './parts'

const TOP = 10
const percent = (value) => (value === null ? '—' : `${value}%`)
// "below 35%" -> "<35", "35–54%" -> "35–54", "75% or more" -> "75+"
const shortRange = (text) => text.replace('below ', '<').replace('% or more', '+').replace('%', '')

// Everything that depends on the chosen dates.
export default function PeriodReport({ report }) {
  const { range, summary, trend, scoreBands, grades, subjects, weakTopics, totalStudents, passMark, minTopicAnswers } = report
  const { current, previous } = summary
  const than = range.days > 1 ? `the ${range.days} days before` : range.from === toDay(new Date()) ? 'yesterday' : 'the day before'
  const per = range.interval

  const labels = trend.map((b) => bucketLabel(b, per))
  const titles = trend.map((b) => bucketTitle(b, per))
  const past = trend.map((b, i) => ({ ...b, title: titles[i] })).filter((b) => b.quizzes !== null)
  const fewPoints = trend.length <= 31

  const realSubjects = subjects.filter((s) => s.id !== 'unknown')
  const used = subjects.filter((s) => s.quizzes > 0)
  const byStudents = [...subjects].sort((a, b) => b.activeStudents - a.activeStudents || b.quizzes - a.quizzes || a.name.localeCompare(b.name))
  const popular = byStudents.filter((s) => s.quizzes > 0).slice(0, TOP)
  const byQuizzes = [...used].sort((a, b) => b.quizzes - a.quizzes || a.name.localeCompare(b.name))
  const busiest = byQuizzes.slice(0, TOP)
  const idle = realSubjects.filter((s) => !s.quizzes).length
  const shownGrades = grades.filter((g) => g.grade !== 'Not set' || g.quizzes > 0)
  const emptyGrades = shownGrades.filter((g) => !g.students).map((g) => g.grade)
  const noQuizzes = current.quizzes ? '' : 'No quizzes in these dates.'
  const topNote = used.length > TOP ? ` The chart shows ${TOP}; the table lists all.` : ''

  return (
    <>
      <div className="stat-tiles an-tiles">
        <Tile tone="lavender" label="Quizzes taken" value={current.quizzes}>
          <Change now={current.quizzes} before={previous.quizzes} than={than} />
        </Tile>
        <Tile tone="cream" label="Active students" value={<>{current.activeStudents}<span className="an-of"> of {totalStudents}</span></>}>
          <Change now={current.activeStudents} before={previous.activeStudents} than={than} />
        </Tile>
        <Tile tone="mint" label="Average score" value={percent(current.averageScore)}>
          <Change now={current.averageScore} before={previous.averageScore} points than={than} />
        </Tile>
        <Tile tone="blush" label="Pass rate" value={percent(current.passRate)}>
          <Change now={current.passRate} before={previous.passRate} points than={than} />
          <div>Pass = {passMark}% or more</div>
        </Tile>
      </div>

      <h4 className="section-eyebrow">Student engagement</h4>
      <div className="an-grid">
        <ChartCard
          title="Student activity"
          note={`Students who took a quiz, and new sign-ups, per ${per}.`}
          empty={past.some((b) => b.activeStudents || b.newStudents) ? '' : 'No student activity in these dates.'}
          table={{
            columns: [{ label: 'When' }, { label: 'Active students', number: true }, { label: 'New sign-ups', number: true }],
            rows: past.map((b) => [b.title, b.activeStudents, b.newStudents]),
          }}
        >
          <div className="an-plot">
            <Line
              aria-label="Line chart of active students and new sign-ups over time"
              data={{
                labels,
                datasets: [
                  lineSet('Active students', trend.map((b) => b.activeStudents), COLORS.primary, { points: fewPoints }),
                  lineSet('New sign-ups', trend.map((b) => b.newStudents), COLORS.second, { points: fewPoints }),
                ],
              }}
              options={timeOptions({ titles })}
              plugins={[crosshair]}
            />
          </div>
        </ChartCard>

        <ChartCard
          title="Quiz activity"
          note={`Quizzes completed per ${per}.`}
          empty={noQuizzes}
          table={{
            columns: [{ label: 'When' }, { label: 'Quizzes', number: true }, { label: 'Questions answered', number: true }],
            rows: past.map((b) => [b.title, b.quizzes, b.questionsAnswered]),
          }}
        >
          <div className="an-plot">
            <Line
              aria-label="Area chart of quizzes completed over time"
              data={{ labels, datasets: [lineSet('Quizzes', trend.map((b) => b.quizzes), COLORS.primary, { area: true, points: fewPoints })] }}
              options={timeOptions({
                titles,
                legend: false,
                footer: (i) => (trend[i] ? `Questions answered: ${trend[i].questionsAnswered}` : ''),
              })}
              plugins={[crosshair]}
            />
          </div>
        </ChartCard>

        <ChartCard
          wide
          title="Students per subject"
          note="Students who took at least one quiz in the subject. The app has no separate subject enrolment."
          empty={noQuizzes}
          footnote={`${idle} of ${realSubjects.length} subjects had no quiz in these dates.${topNote}`}
          table={{
            columns: [{ label: 'Subject' }, { label: 'Students', number: true }, { label: 'Quizzes', number: true }],
            rows: byStudents.map((s) => [s.name, s.activeStudents, s.quizzes]),
          }}
        >
          <div className="an-plot" style={{ height: rowsHeight(popular.length) }}>
            <Bar
              aria-label="Bar chart of students per subject"
              data={{ labels: popular.map((s) => s.name), datasets: [barSet('Students', popular.map((s) => s.activeStudents), COLORS.primary)] }}
              options={barOptions({ sideways: true, footer: (i) => (popular[i] ? `Quizzes: ${popular[i].quizzes}` : '') })}
              plugins={[barValues]}
            />
          </div>
        </ChartCard>
      </div>

      <h4 className="section-eyebrow">Quiz performance</h4>
      <div className="an-grid">
        <ChartCard
          title="Learning progress"
          note={`Average score and pass rate per ${per}.`}
          empty={noQuizzes}
          table={{
            columns: [{ label: 'When' }, { label: 'Average score', number: true }, { label: 'Pass rate', number: true }, { label: 'Quizzes', number: true }],
            rows: past.filter((b) => b.quizzes).map((b) => [b.title, percent(b.averageScore), percent(b.passRate), b.quizzes]),
          }}
        >
          <div className="an-plot">
            <Line
              aria-label="Line chart of average score and pass rate over time"
              data={{
                labels,
                datasets: [
                  lineSet('Average score', trend.map((b) => b.averageScore), COLORS.primary),
                  lineSet('Pass rate', trend.map((b) => b.passRate), COLORS.second),
                ],
              }}
              options={timeOptions({ titles, percent: true, footer: (i) => (trend[i] ? `Quizzes: ${trend[i].quizzes}` : '') })}
              plugins={[crosshair]}
            />
          </div>
        </ChartCard>

        <ChartCard
          title="Score distribution"
          note="Quizzes in each O/L grade band, by score (%)."
          empty={noQuizzes}
          footnote={`The red bar (W) is below the pass mark of ${passMark}%.`}
          table={{
            columns: [{ label: 'Grade' }, { label: 'Score' }, { label: 'Quizzes', number: true }, { label: 'Share', number: true }],
            rows: [...scoreBands].reverse().map((b) => [b.key, b.range, b.count, `${share(b.count, current.quizzes)}%`]),
          }}
        >
          <div className="an-plot">
            <Bar
              aria-label="Bar chart of quizzes in each grade band"
              data={{
                labels: scoreBands.map((b) => [b.key, shortRange(b.range)]),
                datasets: [barSet('Quizzes', scoreBands.map((b) => b.count), scoreBands.map((b) => (b.key === 'W' ? COLORS.fail : COLORS.primary)))],
              }}
              options={barOptions({ everyLabel: true, titles: scoreBands.map((b) => `${b.key}: ${b.range}`) })}
              plugins={[barValues]}
            />
          </div>
        </ChartCard>

        <ChartCard
          wide
          title="Results by subject"
          note="Average score and pass rate for each subject with quizzes."
          empty={noQuizzes}
          footnote={used.length > TOP ? `The chart shows the ${TOP} subjects with the most quizzes; the table lists all.` : ''}
          table={{
            columns: [{ label: 'Subject' }, { label: 'Quizzes', number: true }, { label: 'Students', number: true }, { label: 'Average score', number: true }, { label: 'Pass rate', number: true }],
            rows: byQuizzes.map((s) => [s.name, s.quizzes, s.activeStudents, percent(s.averageScore), percent(s.passRate)]),
          }}
        >
          <div className="an-plot" style={{ height: rowsHeight(busiest.length, 2) }}>
            <Bar
              aria-label="Bar chart of average score and pass rate by subject"
              data={{
                labels: busiest.map((s) => s.name),
                datasets: [
                  barSet('Average score', busiest.map((s) => s.averageScore), COLORS.primary, SIDE_BY_SIDE_FLAT),
                  barSet('Pass rate', busiest.map((s) => s.passRate), COLORS.second, SIDE_BY_SIDE_FLAT),
                ],
              }}
              options={barOptions({ sideways: true, percent: true, legend: true, footer: (i) => (busiest[i] ? `Quizzes: ${busiest[i].quizzes}` : '') })}
            />
          </div>
        </ChartCard>
      </div>

      <h4 className="section-eyebrow">Grade performance</h4>
      <div className="an-grid">
        <ChartCard
          wide
          title="Grade comparison"
          note="All subjects together."
          footnote={emptyGrades.length ? `${emptyGrades.join(' and ')}: no students yet.` : ''}
        >
          <div className="an-compare">
            {noQuizzes ? <p className="an-empty">{noQuizzes}</p> : (
              <div className="an-plot an-plot-short">
                <Bar
                  aria-label="Bar chart comparing average score and pass rate between grades"
                  data={{
                    labels: shownGrades.map((g) => g.grade),
                    datasets: [
                      barSet('Average score', shownGrades.map((g) => g.averageScore), COLORS.primary, SIDE_BY_SIDE),
                      barSet('Pass rate', shownGrades.map((g) => g.passRate), COLORS.second, SIDE_BY_SIDE),
                    ],
                  }}
                  options={barOptions({ percent: true, legend: true, footer: (i) => (shownGrades[i] ? `Quizzes: ${shownGrades[i].quizzes}` : '') })}
                />
              </div>
            )}
            <DataTable
              full
              columns={[{ label: 'Grade' }, { label: 'Students', number: true }, { label: 'Active', number: true }, { label: 'Quizzes', number: true }, { label: 'Average', number: true }, { label: 'Pass rate', number: true }]}
              rows={shownGrades.map((g) => [g.grade.replace(' ', ' '), g.students, g.activeStudents, g.quizzes, percent(g.averageScore), percent(g.passRate)])}
            />
          </div>
        </ChartCard>

        <ChartCard
          wide
          title="Average score by subject and grade"
          note="The number of quizzes is in the table."
          empty={noQuizzes}
          table={{
            columns: [{ label: 'Subject' }, ...shownGrades.map((g) => ({ label: g.grade, number: true }))],
            rows: byQuizzes.map((s) => [s.name, ...shownGrades.map((g) => (s.quizzesByGrade[g.grade] ? `${s.scoreByGrade[g.grade]}% (${s.quizzesByGrade[g.grade]})` : '—'))]),
          }}
        >
          <div className="an-plot" style={{ height: rowsHeight(busiest.length, shownGrades.length) }}>
            <Bar
              aria-label="Bar chart of average score for each subject, split by grade"
              data={{
                labels: busiest.map((s) => s.name),
                datasets: shownGrades.map((g) => barSet(g.grade, busiest.map((s) => s.scoreByGrade[g.grade]), GRADE_COLORS[g.grade], SIDE_BY_SIDE_FLAT)),
              }}
              options={barOptions({ sideways: true, percent: true, legend: true })}
            />
          </div>
        </ChartCard>
      </div>

      <ChartCard
        wide
        title="Sub-topics that need attention"
        note={`Lowest share of correct answers first. Sub-topics with fewer than ${minTopicAnswers} answered questions are left out.`}
        empty={weakTopics.length ? '' : 'Not enough answers in these dates yet.'}
      >
        <DataTable
          full
          columns={[{ label: 'Sub-topic' }, { label: 'Questions', number: true }, { label: 'Correct' }]}
          rows={weakTopics.map((t) => [
            <>{t.name}<span className="an-sub">{t.subject}</span></>,
            t.answered,
            <div className="inline-progress an-correct">
              <div className="inline-progress-track">
                <div className="inline-progress-fill" style={{ width: `${t.percent}%`, background: t.percent < passMark ? COLORS.fail : COLORS.primary }} />
              </div>
              <span>{t.percent}%</span>
            </div>,
          ])}
        />
      </ChartCard>
    </>
  )
}
