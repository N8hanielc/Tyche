import type { Metadata } from "next";
import { LEGAL } from "@/lib/legal";
import { LegalPage } from "../legal-page";

export const metadata: Metadata = { title: "Rules & how Tyche works · Tyche" };

/* Numbers below match the defaults in supabase/schema.sql (tyche_private.cfg) and arcade.sql. */
export default function RulesPage() {
  return (
    <LegalPage
      title="Rules & how Tyche works"
      intro={
        <p>
          How challenges are made, joined and settled, how disputes work, what points are, and the fair-play rules everyone agrees to. These rules are part of our{" "}
          <a className="text-lav" href="/terms">Terms of Service</a>. Admins can adjust some of the numbers below; the app always shows the current ones.
        </p>
      }
      sections={[
        {
          h: "Points",
          body: (
            <>
              <ul>
                <li><b>Points are a game score, not money.</b> They have no cash value, can’t be bought on their own, and can’t be cashed out, sold, traded, transferred to another person, or exchanged for prizes.</li>
                <li>New accounts start with <b>1,000 points</b>.</li>
                <li><b>Daily refill:</b> claim free points once a day (10 points, or 100 with Tyche+). Unclaimed days don’t stack.</li>
                <li><b>Minimum stake:</b> 50 points to take a side on a points challenge. Bragging-rights challenges cost nothing to join, and Game Night Wild Props are a flat 20 points.</li>
                <li>Your balance can’t go below zero, and you can only stake points you have.</li>
                <li><b>Tyche+</b> is an optional paid membership with extras like a bigger daily refill and higher limits. Paying never turns points into money, and points can’t be refunded for cash.</li>
              </ul>
            </>
          ),
        },
        {
          h: "Creating a challenge",
          body: (
            <ul>
              <li>Ask a question with an outcome people can check later: Over/Under, Yes/No, Pick One, or Exact Number.</li>
              <li>Choose your side and stake (or host without a side), who can join (friends, a link, a group, or public), when joining closes, the tie rule, and who confirms the result.</li>
              <li>Once published, the question, sides and rules can’t be edited, so nobody can change the bet after people are in.</li>
              <li>Free accounts can host 5 open challenges at a time.</li>
              <li>Not allowed: challenges about anyone’s safety or self-harm, dangerous stunts, illegal activity, anyone under 18, harassment, or anything sexual. We remove these and may suspend the account.</li>
            </ul>
          ),
        },
        {
          h: "Joining (accepting) a challenge",
          body: (
            <ul>
              <li>Pick a side and stake points before joining closes. Your stake leaves your balance right away and is held until the challenge settles.</li>
              <li><b>No betting against yourself.</b> If you’re the subject of an option (for example “Who gets caught without saying Uno?”), you can’t pick the outcome where you lose. You can always back yourself to win.</li>
              <li>By joining you accept the challenge’s rules as shown, including who confirms the result.</li>
            </ul>
          ),
        },
        {
          h: "How payouts work",
          body: (
            <ul>
              <li><b>Even pool:</b> winners get their stake back plus a share of the losers’ points, in proportion to what they staked. Example: winners staked 50, 100 and 150 against 100 on the losing side; they get back 67, 133 and 200.</li>
              <li><b>Custom odds:</b> a winning stake pays stake × the odds the creator set.</li>
              <li><b>Bragging rights:</b> no points move. The loser does the forfeit.</li>
              <li><b>Ties:</b> everyone gets their stake back. With “Run it back,” a tied vote gets one rematch round first.</li>
              <li>Shares are rounded to whole points.</li>
            </ul>
          ),
        },
        {
          h: "Settling the result",
          body: (
            <>
              <p>When the event is over, <b>the creator is responsible for posting the result</b> (photos or screenshots can be attached as evidence). Then it depends on who confirms results for that challenge:</p>
              <ul>
                <li><b>Creator calls it:</b> the result is final when the creator posts it. Only join these with people you trust.</li>
                <li><b>Group confirms:</b> one other participant has to confirm. If nobody disputes within <b>24 hours</b>, the result is final.</li>
                <li><b>Everyone votes:</b> participants vote (no voting for yourself). Majority wins once at least 3 have voted, or everyone if fewer are playing.</li>
                <li><b>Game Night:</b> the host enters scores and props settle from the scoreboard. The host can fix a wrong result, which reverses and redoes the payouts.</li>
              </ul>
              <p><b>If the result is late:</b> the creator gets reminders when it’s due and again over the next two days. After <b>72 hours</b> it goes to a participant vote for 24 hours (with a reminder before it closes). If nobody votes, there’s one last 24-hour round. Only if that’s empty too is everyone refunded.</p>
            </>
          ),
        },
        {
          h: "Disputes",
          body: (
            <>
              <ol className="list-decimal space-y-1.5 pl-5">
                <li><b>Dispute it.</b> Any participant can tap Dispute during the 24-hour review and say why. Disputing removes your confirmation.</li>
                <li><b>Two disputes freeze the result</b> and send it to a vote right away. One dispute that’s still standing when the review ends also goes to a vote.</li>
                <li><b>Vote.</b> Participants vote on the real outcome for 12 hours. Majority wins; a tie or an empty vote refunds everyone.</li>
                <li><b>Resubmit.</b> The creator can post a corrected result with evidence at any point before it settles, which restarts the review.</li>
                <li>
                  <b>Escalate to Tyche.</b> If you think a result was faked or someone is cheating, email{" "}
                  <a className="text-lav" href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> with the challenge name. Admins can review the Room, correct a result, return points, and restrict or suspend accounts. Admin decisions are final.
                </li>
              </ol>
            </>
          ),
        },
        {
          h: "Fair play: duplicate accounts and rigged results",
          body: (
            <ul>
              <li><b>One person, one account.</b> Extra accounts used to farm points, vote twice or back up your own results aren’t allowed.</li>
              <li>Tyche gives each install of the app a random device ID. Accounts on the same device <b>can’t play in the same challenge</b>, <b>can’t confirm each other’s results</b>, and <b>can’t both dispute or vote</b> on the same challenge.</li>
              <li>A device used by more than one account is flagged for an admin to review.</li>
              <li>Results can only be posted by the creator, confirmed by other participants, and changed through the dispute process above. Payouts are calculated on our servers, not in the app.</li>
              <li>Arcade luck games are dealt on our servers, and every Arcade game has stake, payout and daily-winnings caps.</li>
              <li>Cheating, collusion, manipulating results or exploiting bugs can lead to reversed results, removed points, and a restricted or suspended account.</li>
            </ul>
          ),
        },
        {
          h: "Arcade",
          body: (
            <ul>
              <li>Solo mini games played for points against preset multipliers, not against other people. Points only, no cash value.</li>
              <li>Limits: up to 250 points per run, no run pays more than 25× its stake, and you can win at most 2,000 net points a day in the Arcade.</li>
            </ul>
          ),
        },
        {
          h: "Age",
          body: (
            <ul>
              <li><b>Tyche is for people 18 and older.</b> You enter your date of birth when you sign up. We check it and don’t store it.</li>
              <li>If someone under 18 tries to sign up, sign-up stays closed on that device.</li>
              <li>If you think someone under 18 is using Tyche, email us and we’ll close the account.</li>
            </ul>
          ),
        },
      ]}
    />
  );
}
