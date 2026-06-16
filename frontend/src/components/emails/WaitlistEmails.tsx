import * as React from 'react';
import { Html, Head, Body, Container, Text, Section, Hr, Button } from '@react-email/components';
import { 
  main, 
  container, 
  logo, 
  heading, 
  paragraph, 
  buttonContainer, 
  button, 
  hr, 
  footer, 
  codeContainer, 
  codeText 
} from './styles';

interface BaseEmailProps {
  userName: string;
}

// 1. Waitlist Joined
export const WaitlistJoinedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Text style={logo}>CLIENTHUNTER PRO</Text>
        <Text style={heading}>You&apos;re on the list, {userName}!</Text>
        <Text style={paragraph}>
          Thank you for joining our waitlist. We are thrilled to have you! We are currently reviewing applications and will notify you as soon as your access is approved.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          If you have any questions or need assistance, simply reply to this email. Our support team is here to help.
        </Text>
      </Container>
    </Body>
  </Html>
);

// 2. Access Approved
export const AccessApprovedEmail = ({ userName, loginUrl }: BaseEmailProps & { loginUrl: string }) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Text style={logo}>CLIENTHUNTER PRO</Text>
        <Text style={heading}>Welcome aboard, {userName}!</Text>
        <Text style={paragraph}>
          Great news! Your waitlist application has been approved. You now have full access to the ClientHunter Pro platform.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={loginUrl}>
            Log In to Your Account
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          If the button above does not work, copy and paste this verification URL into your browser:
        </Text>
        <Section style={codeContainer}>
          <Text style={codeText}>{loginUrl}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

// 3. Access Rejected
export const AccessRejectedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Text style={logo}>CLIENTHUNTER PRO</Text>
        <Text style={heading}>Update on your application, {userName}</Text>
        <Text style={paragraph}>
          Thank you for your interest and for taking the time to apply to ClientHunter Pro. After careful review, we are unable to grant you access at this time.
        </Text>
        <Text style={paragraph}>
          We appreciate your support and interest in our platform, and we wish you the best in your client sourcing endeavors.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          If you have any questions regarding this decision, reply to this email to contact our team.
        </Text>
      </Container>
    </Body>
  </Html>
);

// 4. Access Suspended
export const AccessSuspendedEmail = ({ userName }: BaseEmailProps) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Text style={logo}>CLIENTHUNTER PRO</Text>
        <Text style={heading}>Account Suspension Notice</Text>
        <Text style={paragraph}>
          Hi {userName},
        </Text>
        <Text style={paragraph}>
          We are writing to inform you that your access to the ClientHunter Pro platform has been temporarily suspended by an administrator.
        </Text>
        <Text style={paragraph}>
          If you believe this is a mistake or would like to appeal this decision, please reply to this email to contact our administrator team.
        </Text>
        <Hr style={hr} />
        <Text style={footer}>
          This email was sent by ClientHunter Pro administration.
        </Text>
      </Container>
    </Body>
  </Html>
);

// 5. Access Restored
export const AccessRestoredEmail = ({ userName, loginUrl }: BaseEmailProps & { loginUrl: string }) => (
  <Html>
    <Head />
    <Body style={main}>
      <Container style={container}>
        <Text style={logo}>CLIENTHUNTER PRO</Text>
        <Text style={heading}>Your access is restored, {userName}!</Text>
        <Text style={paragraph}>
          Good news! The suspension on your account has been lifted, and your access to ClientHunter Pro has been fully restored.
        </Text>
        <Section style={buttonContainer}>
          <Button style={button} href={loginUrl}>
            Log In Now
          </Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          If the button above does not work, copy and paste this login URL into your browser:
        </Text>
        <Section style={codeContainer}>
          <Text style={codeText}>{loginUrl}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
);
