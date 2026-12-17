from flask_wtf import FlaskForm
from wtforms import HiddenField, SelectField, StringField, TextAreaField
from wtforms.validators import DataRequired, Email, Length, Optional, ValidationError

from app.project_urls import safe_project_url
from app.website_services import PROJECT_TYPES, TIMELINES


class ContactForm(FlaskForm):
    name = StringField("Name", validators=[DataRequired(), Length(max=120)])
    email = StringField("Email", validators=[DataRequired(), Email(), Length(max=255)])
    subject = StringField("Subject", validators=[DataRequired(), Length(max=200)])
    message = TextAreaField("Message", validators=[DataRequired(), Length(min=10, max=5000)])
    website = HiddenField("Website")


def http_website(_form, field):
    if not field.data.lower().startswith(("https://", "http://")) or not safe_project_url(field.data):
        raise ValidationError("Enter a full website address beginning with https:// or http://.")


class WebsiteInquiryForm(ContactForm):
    name = StringField("Full name", validators=[DataRequired(), Length(max=120)])
    email = StringField("Email address", validators=[DataRequired(), Email(), Length(max=255)])
    subject = None
    project_type = SelectField("Project type", choices=[("", "Choose a project type"), *PROJECT_TYPES.items()], validators=[DataRequired()])
    business = StringField("Business or organization (optional)", validators=[Optional(), Length(max=160)])
    existing_url = StringField("Existing website URL (optional)", validators=[Optional(), Length(max=500), http_website])
    budget = StringField("Estimated budget (optional)", validators=[Optional(), Length(max=80)])
    timeline = SelectField("Preferred timeline (optional)", choices=[("", "Choose a preference"), *TIMELINES.items()])
    message = TextAreaField("Project requirements", validators=[DataRequired(), Length(min=10, max=5000)])

