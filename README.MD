# AI Assistant

A small email assistant I'm building to learn DevOps properly, one piece at a time.

The idea: it looks at your emails and sorts them into **urgent**, **important** or **normal**. If something is really urgent, it flags it so an alarm can go off. Later it will do more of what a virtual assistant does, like reminders and meeting notes.

It's a learning project, so it's small on purpose. Below is what it does today, and what it doesn't do yet.

## How it's put together

Two small services live in this one repository (that's called a monorepo). Each one has its own folder, its own tests and its own Dockerfile, so I can change one without touching the other.

```
ai-assistant/
├── agent/        the brain: sorts emails and talks to the AI
├── connector/    hands emails to the agent (fake inbox for now)
├── docker-compose.yml
├── .env.example
└── .github/workflows/   one pipeline per service
```

How a request flows:

```
you  ->  agent  ->  connector   (asks for the emails)
            |
            ->  AI model        (decides urgent / important / normal)
            ->  keyword rules   (used instead if the AI fails)
```

## What it does right now

- **Sorts emails** with an AI model, and puts the urgent ones first.
- **Falls back to simple keyword rules** if the AI is down, slow, or gives a strange answer, so it keeps working.
- **Only accepts three possible answers** from the AI. Even if someone tries to trick it with text inside an email, it can't do anything except pick one of three words.
- **Only flags an alarm when the AI confirms** the email is urgent. Otherwise anyone could set off alarms just by typing "urgent" in an email.
- **Keeps the connector private.** It has no public port, so only the agent can reach it.
- **Keeps secrets out of Git and out of the images.** Keys live in a `.env` file that is never committed.
- **Tests and builds each service on its own.** The GitHub pipelines only run for the service whose folder changed.

## What it doesn't do yet

I'd rather be upfront about this.

- It uses a **sample inbox**, not a real mailbox. Connecting a real one needs OAuth and a lot of care, so that comes later.
- Nothing actually **sounds an alarm** yet. The agent only marks emails with `alarm: true`.
- It isn't **deployed anywhere**. It runs on my computer.
- No account-discovery feature yet, and no LinkedIn connection.