# Story Draft Quality Checklist

## Basic Information
- [ ] Story ID follows sequential pattern (Epic.Story)
- [ ] Title is concise and descriptive
- [ ] Status is "Draft" or "Ready"
- [ ] Metadata YAML block is complete

## Content Quality
- [ ] "As a... I want... So that..." statement is clear
- [ ] Context section explains the "Why" and links to PRD/Architecture
- [ ] Acceptance Criteria are measurable and pass/fail (AC1, AC2...)
- [ ] Scope clearly defines IN and OUT boundaries
- [ ] Tasks are technical, sequential, and linked to ACs

## Architectural Alignment
- [ ] Source references are included for all technical details `[Source: ...]`
- [ ] File paths follow the Project Structure Guide
- [ ] Technical constraints are documented
- [ ] No new patterns introduced without Architect approval

## Handoff Readiness
- [ ] CodeRabbit section populated with correct specialized agents
- [ ] Complexity and priority assigned
- [ ] All blockers identified and listed
- [ ] `tsc --noEmit` and `lint` added as mandatory tasks
