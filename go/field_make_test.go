package larakit

import (
	"context"
	"encoding/json"
	"strings"
	"testing"

	"go.laravel.com/web"
)

// A field made from a key alone has a label made from it.
func TestFieldsMadeFromAKey(t *testing.T) {
	const key = "published_at"
	search := func(context.Context, string) ([]Choice, error) { return nil, nil }
	find := func(context.Context, []string) ([]Choice, error) { return nil, nil }
	for _, tc := range []struct {
		field Field
		kind  string
	}{
		{TextInput(key), "text"},
		{Textarea(key), "textarea"},
		{RichEditor(key), "rich"},
		{Checkbox(key), "checkbox"},
		{Toggle(key), "toggle"},
		{Select(key), "select"},
		{Radio(key), "radio"},
		{ToggleButtons(key), "buttons"},
		{CheckboxList(key), "checkboxes"},
		{DatePicker(key), "date"},
		{DateTimePicker(key), "datetime"},
		{TimePicker(key), "time"},
		{TagsInput(key), "tags"},
		{KeyValue(key), "keyvalue"},
		{Slider(key), "slider"},
		{CodeEditor(key), "code"},
		{MarkdownEditor(key), "markdown"},
		{OneTimeCode(key), "otp"},
		{FileUpload(key), "file"},
		{CustomField("stars/rating", key), "stars/rating"},
		{Repeater(key, "", TextInput("sku")), "repeater"},
		{SelectSearch(key, "", search, find), "select"},
		{SelectFrom[shelfItem](key, "", "title", nil), "select"},
		{SelectMany[shelfItem](key, "", "title", nil), "select"},
	} {
		f := tc.field
		if f.Key != key || f.Text != "Published at" || f.Type != tc.kind || !f.made {
			t.Errorf("%s: got %q %q %q, made %v", tc.kind, f.Key, f.Text, f.Type, f.made)
		}
	}
	if f := RolesField(); f.Key != "roles" || f.Text != "Roles" || !f.made {
		t.Errorf("the roles field: got %q %q, made %v", f.Key, f.Text, f.made)
	}
	if f := TextInput(""); f.Text != "" {
		t.Errorf("an empty key made the label %q", f.Text)
	}
}

// The label argument of 0.5 still works and sends the same JSON.
func TestFieldsWithALabelArgument(t *testing.T) {
	same := func(old, now Field) {
		t.Helper()
		a, errA := json.Marshal(old)
		b, errB := json.Marshal(now)
		if errA != nil || errB != nil || string(a) != string(b) || !strings.Contains(string(a), `"label":"`) {
			t.Errorf("%s (%v)\n%s (%v)", a, errA, b, errB)
		}
	}
	same(TextInput("title", "Headline"), TextInput("title").Label("Headline"))
	same(RolesField("Access"), RolesField().Label("Access"))
	options := []Choice{{Value: "draft", Label: "draft"}, {Value: "published", Label: "published"}}
	same(Select("status", "State", "draft", "published"), Select("status").Label("State").Choices(options...))
	same(Radio("status", "State", "draft", "published"), Radio("status").Label("State").Choices(options...))
	same(ToggleButtons("status", "State", "draft", "published"), ToggleButtons("status").Label("State").Choices(options...))
	same(CheckboxList("status", "State", "draft", "published"), CheckboxList("status").Label("State").Choices(options...))
}

// A written label is not made from the key, also when it is empty.
func TestWrittenFieldLabelsAreKept(t *testing.T) {
	for _, tc := range []struct {
		field Field
		want  string
	}{
		{TextInput("title", "Title"), "Title"},
		{TextInput("title", ""), ""},
		{TextInput("title").Label(""), ""},
		{Select("status", "", "draft"), ""},
		{Repeater("items", "Lines", TextInput("sku")), "Lines"},
		{SelectFrom[shelfItem]("owner", "Person", "title", nil), "Person"},
	} {
		if f := tc.field; f.Text != tc.want || f.made {
			t.Errorf("%s: got %q, made %v, want %q", f.Key, f.Text, f.made, tc.want)
		}
	}
}

// The panel check refuses more than one label, also inside a repeater and in the form of a new option.
func TestFieldsHaveOneLabel(t *testing.T) {
	two := TextInput("title", "Title", "Headline")
	save := func(*web.Request) (Choice, error) { return Choice{}, nil }
	for name, err := range map[string]error{
		"field":      two.checkLook(),
		"subfield":   Repeater("items", "", two).checkLook(),
		"new option": (&creating{Fields: []Field{two}, save: save}).check("tag"),
	} {
		if err == nil || !strings.Contains(err.Error(), "a field has one label") {
			t.Errorf("%s: got %v", name, err)
		}
	}
	if err := TextInput("title", "Title").checkLook(); err != nil {
		t.Error(err)
	}
}

// A filter needs a written label: an empty one is refused, not made from the key.
func TestSelectFilterFromNeedsALabel(t *testing.T) {
	f := SelectFilterFrom[shelfItem, shelfItem]("owner_id", "", "title", nil)
	if err := f.prepare(); err == nil || !strings.Contains(err.Error(), "needs a name and a label") {
		t.Errorf("got %v", err)
	}
}
